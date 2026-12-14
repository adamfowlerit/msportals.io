"""Keep _data/changelog.json up to date with portals added to or removed from the site.

The changelog page (changelog.md) and the "What's new" line in the header read that file.

Usage:
  python update_changelog.py BEFORE_SHA AFTER_SHA
      Record what changed in _data/portals between two commits. The GitHub
      workflow runs this on every push to master.

  python update_changelog.py --backfill SINCE_DATE
      Rebuild the changelog from git history, starting at SINCE_DATE (YYYY-MM-DD).

A portal is matched by its primary URL across all pages, so moving a portal to
another group or page, or renaming it, isn't logged. If a portal's URL changes
but its name stays the same, it's logged as "updated". Changes on the same day
are merged, so something added and then removed on the same day cancels out.
"""
import json
import os
import subprocess
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CHANGELOG = os.path.join(REPO, '_data', 'changelog.json')
PORTALS_DIR = '_data/portals'

# JSON file -> section name shown on the site
SECTIONS = {
    'admin': 'Admin',
    'ai': 'AI',
    'user': 'End User',
    'edu': 'Edu',
    'us-govt': 'US Gov',
    'china': 'China',
    'licensing': 'Licensing',
    'consumer': 'Consumer',
    'training': 'Training',
    'thirdparty': '3rd Party',
}


def git(*args):
    return subprocess.run(['git', '-C', REPO, *args], check=True,
                          capture_output=True, text=True, encoding='utf-8').stdout


def norm(url):
    return url.strip().lower().rstrip('/')


def find_portals(node, group=None):
    """Yield (group, portal) for every portal in a file, whatever its layout."""
    if isinstance(node, dict):
        group = node.get('groupName', group)
        if isinstance(node.get('portalName'), str) and isinstance(node.get('primaryURL'), str):
            yield group, node
        for value in node.values():
            yield from find_portals(value, group)
    elif isinstance(node, list):
        for item in node:
            yield from find_portals(item, group)


def load_files(sha, previous=None):
    """Return {file key: parsed JSON} for the portal files at a commit.

    A file that doesn't parse at that commit keeps its contents from `previous`,
    so a broken commit doesn't show up as everything removed and re-added.
    """
    previous = previous or {}
    files = {}
    try:
        listing = git('ls-tree', '--name-only', f'{sha}:{PORTALS_DIR}')
    except subprocess.CalledProcessError:  # folder doesn't exist at this commit
        listing = ''
    for name in listing.split():
        if not name.endswith('.json') or name.endswith('.schema.json'):
            continue
        key = name[:-5]
        try:
            files[key] = json.loads(git('show', f'{sha}:{PORTALS_DIR}/{name}'))
        except (json.JSONDecodeError, subprocess.CalledProcessError):
            if key in previous:
                files[key] = previous[key]
    return files


def index(files):
    """Return {normalised primary URL: portal info} (first listing wins)."""
    portals = {}
    for key in sorted(files, key=lambda k: list(SECTIONS).index(k) if k in SECTIONS else 99):
        for group, portal in find_portals(files[key]):
            url = norm(portal['primaryURL'])
            portals.setdefault(url, {
                'name': portal['portalName'].strip(),
                'url': portal['primaryURL'].strip(),
                'section': SECTIONS.get(key, key),
                'group': group or '',
            })
    return portals


def diff(old_files, new_files):
    old, new = index(old_files), index(new_files)
    added = {u: p for u, p in new.items() if u not in old}
    removed = {u: p for u, p in old.items() if u not in new}

    # Same name, new URL: the portal moved rather than being added and removed.
    updated = []
    removed_by_name = {p['name'].lower(): u for u, p in removed.items()}
    for url, portal in list(added.items()):
        old_url = removed_by_name.get(portal['name'].lower())
        if old_url and old_url in removed:
            updated.append({**portal, 'oldUrl': removed.pop(old_url)['url']})
            del added[url]

    return {'added': list(added.values()), 'removed': list(removed.values()), 'updated': updated}


def merge(changelog, date, changes):
    """Add one commit's changes to the changelog, merging with that day's entry."""
    day = next((d for d in changelog if d['date'] == date), None)
    if day:
        changelog.remove(day)
    else:
        day = {'date': date, 'added': [], 'removed': [], 'updated': []}

    def has(items, url):
        return any(norm(p['url']) == norm(url) for p in items)

    # Skipping items already listed keeps a re-run of the same push from doubling up.
    for portal in changes['removed']:
        if has(day['removed'], portal['url']):
            continue
        same = [p for p in day['added'] if norm(p['url']) == norm(portal['url'])]
        if same:  # added and removed again the same day
            day['added'].remove(same[0])
        else:
            day['removed'].append(portal)
    for portal in changes['added']:
        if has(day['added'], portal['url']):
            continue
        same = [p for p in day['removed'] if norm(p['url']) == norm(portal['url'])]
        if same:  # removed and put back the same day
            day['removed'].remove(same[0])
        else:
            day['added'].append(portal)
    for portal in changes['updated']:
        if has(day['updated'], portal['url']):
            continue
        earlier = [p for p in day['updated'] if norm(p['url']) == norm(portal['oldUrl'])]
        if earlier:  # URL changed twice the same day: keep the first old URL
            portal = {**portal, 'oldUrl': earlier[0]['oldUrl']}
            day['updated'].remove(earlier[0])
        if norm(portal['url']) != norm(portal['oldUrl']):
            day['updated'].append(portal)

    if day['added'] or day['removed'] or day['updated']:
        changelog.append(day)
    changelog.sort(key=lambda d: d['date'], reverse=True)  # newest first
    return changelog


def commit_date(sha):
    return git('log', '-1', '--format=%cs', sha).strip()


def load_changelog():
    if os.path.exists(CHANGELOG):
        with open(CHANGELOG, encoding='utf-8') as f:
            return json.load(f)
    return []


def save_changelog(changelog):
    with open(CHANGELOG, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(changelog, f, indent=2, ensure_ascii=False)
        f.write('\n')


def update(before, after):
    try:  # a new branch or force push gives no usable "before" commit
        git('cat-file', '-e', f'{before}^{{commit}}')
    except subprocess.CalledProcessError:
        before = f'{after}^'
    changes = diff(load_files(before), load_files(after))
    changelog = merge(load_changelog(), commit_date(after), changes)
    save_changelog(changelog)
    print(f"added {len(changes['added'])}, removed {len(changes['removed'])}, "
          f"updated {len(changes['updated'])}")


def backfill(since):
    commits = git('log', '--reverse', '--first-parent', '--format=%H %P',
                  'HEAD', '--', PORTALS_DIR).splitlines()
    changelog = []
    last = {}  # last good contents of each file, so broken commits are skipped over
    for line in commits:
        sha, *parents = line.split()
        before = load_files(parents[0], last) if parents else {}
        after = load_files(sha, before)
        last = after
        date = commit_date(sha)
        if date >= since:
            changelog = merge(changelog, date, diff(before, after))
    save_changelog(changelog)
    print(f'{len(changelog)} days with changes since {since}')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--backfill':
        backfill(sys.argv[2])
    elif len(sys.argv) == 3:
        update(sys.argv[1], sys.argv[2])
    else:
        sys.exit(__doc__)
