"""Check every listed link and report the ones that look dead.

Usage: check_links.py <portal data folder or index.html> [report.md]

Reads the portal JSON files in a folder, or the "const tools = [...]" list in
the tools site's index.html. Writes a Markdown report and, on GitHub Actions,
sets the output "dead" to the number of dead links.

Dead     = the host doesn't exist, the certificate is bad, the page is 404/410, or
           Azure says the site has been stopped, on two tries.
Unsure   = refused (401, 403, 429), server error or timeout. Many sites refuse
           automated checks, so these are listed in the run summary only.
Moved    = ends up on a different host. Also in the run summary only, because
           Microsoft portals redirect to sign-in pages all the time.
"""
import glob
import http.client
import json
import os
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, urlsplit

TIMEOUT = 25
WORKERS = 16
RETRY_WAIT = 20
GITHUB_GAP = 0.7  # seconds between github.com requests, which it limits when they come too fast
AGENT = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
         'Chrome/140.0 Safari/537.36')
SIGN_IN = ('login.', 'signin.', 'account.live.com', 'accounts.google.com')


def load(source):
    """Return {url: [names]} with fragments removed and tenant placeholders skipped."""
    pairs = []
    if os.path.isdir(source):
        for path in sorted(glob.glob(os.path.join(source, '*.json'))):
            if path.endswith('.schema.json'):
                continue
            page = os.path.splitext(os.path.basename(path))[0]
            for group in json.load(open(path, encoding='utf-8')):
                for portal in group.get('portals', []):
                    name = f"{portal['portalName']} ({page})"
                    pairs.append((portal['primaryURL'], name))
                    pairs += [(s['url'], name) for s in portal.get('secondaryURLs') or []]
    else:
        html = open(source, encoding='utf-8').read()
        tools = json.loads(re.search(r'const tools = (\[.*?\]);\r?\n', html, re.S).group(1))
        for tool in tools:
            pairs.append((tool['u'], tool['n']))
            if tool.get('s'):
                pairs.append((tool['s'], tool['n']))
    links = {}
    for url, name in pairs:
        if '{' in url:
            continue
        names = links.setdefault(url.split('#')[0].strip(), [])
        if name not in names:
            names.append(name)
    return links


def error_page(error):
    """Return the body of an error page, or nothing if it can't be read."""
    try:
        return error.read(20000)
    except (OSError, http.client.HTTPException):
        return b''


def fetch(url):
    """Return (status, detail), where status is ok, moved, unsure or dead."""
    request = urllib.request.Request(quote(url, safe="%/:=&?~#+!$,;'@()*[]"), headers={
        'User-Agent': AGENT, 'Accept': 'text/html,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9'})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            before = urlsplit(url).hostname.removeprefix('www.')
            after = (urlsplit(response.geturl()).hostname or '').removeprefix('www.')
            if before != after and not after.startswith(SIGN_IN):
                return 'moved', f'now goes to {after}'
            return 'ok', ''
    except urllib.error.HTTPError as e:
        if e.code == 403 and b'web app is stopped' in error_page(e):
            return 'dead', 'the owner has stopped this site'
        return ('dead' if e.code in (404, 410) else 'unsure'), f'HTTP {e.code}'
    except urllib.error.URLError as e:
        reason = e.reason
        if isinstance(reason, socket.gaierror):
            # EAI_AGAIN is a temporary lookup failure, not proof the name is gone
            return ('unsure' if reason.errno == socket.EAI_AGAIN else 'dead'), 'the address does not exist'
        if isinstance(reason, ssl.SSLCertVerificationError):
            # 20 = the site doesn't send its full certificate chain, which browsers work around
            status = 'unsure' if reason.verify_code == 20 else 'dead'
            return status, f'certificate problem: {reason.verify_message}'
        return 'unsure', str(reason)[:120]
    except (OSError, http.client.HTTPException, ValueError) as e:
        return 'unsure', (str(e) or type(e).__name__)[:120]


def fetch_github(urls):
    """Check github.com links one at a time, waiting whenever GitHub says to slow down."""
    results = {}
    for url in urls:
        for _ in range(4):
            results[url] = fetch(url)
            if results[url][1] != 'HTTP 429':
                break
            time.sleep(60)
        time.sleep(GITHUB_GAP)
    return results


def fetch_all(urls):
    github = [u for u in urls if urlsplit(u).hostname == 'github.com']
    others = [u for u in urls if urlsplit(u).hostname != 'github.com']
    with ThreadPoolExecutor(WORKERS + 1) as pool:
        slow = pool.submit(fetch_github, github)
        results = dict(zip(others, pool.map(fetch, others)))
        results.update(slow.result())
    return results


def main():
    links = load(sys.argv[1])
    report = sys.argv[2] if len(sys.argv) > 2 else 'link-report.md'
    results = fetch_all(links)
    again = [u for u, r in results.items() if r[0] in ('dead', 'unsure')]
    time.sleep(RETRY_WAIT if again else 0)
    results.update(fetch_all(again))

    def rows(status):
        found = sorted((links[u][0].lower(), u, r[1]) for u, r in results.items() if r[0] == status)
        return [f"- {', '.join(links[u])}: <{u}> ({why})" for _, u, why in found]

    dead, unsure, moved = rows('dead'), rows('unsure'), rows('moved')
    intro = f'Checked {len(links)} links: {len(dead)} dead, {len(unsure)} could not be checked, {len(moved)} moved.'
    with open(report, 'w', encoding='utf-8') as f:
        f.write(f'{intro}\n\n' + '\n'.join(dead) + '\n')
    details = '\n'.join([intro, '', '## Dead', *dead, '', '## Could not be checked', *unsure, '', '## Moved', *moved, ''])
    print(details)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
            f.write(details)
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as f:
            f.write(f'dead={len(dead)}\n')


if __name__ == '__main__':
    main()
