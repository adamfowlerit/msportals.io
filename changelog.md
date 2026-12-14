---
layout: page
title: What's New
permalink: /changelog/
search: false
---

Portals added to, removed from or moved to a new URL on this site, newest first. This page updates itself whenever the portal list changes. Moving a portal to another section or renaming it isn't listed here.

{% for day in site.data.changelog %}
<section class="changelog-day">
<h2>{{ day.date | date: "%-d %B %Y" }}</h2>
{% if day.added.size > 0 %}
<h3 class="changelog-added">Added ({{ day.added.size }})</h3>
<ul>
{% for p in day.added %}<li><a href="{{ p.url }}" target="_blank" rel="noopener">{{ p.name }}</a> <span class="changelog-where">{{ p.section }}{% if p.group != '' %} › {{ p.group }}{% endif %}</span></li>
{% endfor %}</ul>
{% endif %}
{% if day.updated.size > 0 %}
<h3 class="changelog-updated">New URL ({{ day.updated.size }})</h3>
<ul>
{% for p in day.updated %}<li><a href="{{ p.url }}" target="_blank" rel="noopener">{{ p.name }}</a> <span class="changelog-where">was {{ p.oldUrl }}</span></li>
{% endfor %}</ul>
{% endif %}
{% if day.removed.size > 0 %}
<h3 class="changelog-removed">Removed ({{ day.removed.size }})</h3>
<ul>
{% for p in day.removed %}<li>{{ p.name }} <span class="changelog-where">{{ p.url }}</span></li>
{% endfor %}</ul>
{% endif %}
</section>
{% endfor %}
