---
layout: page
title: All MS Portals
search: true
# Shown first, in this order: the nine portals with the most clicks in Google Analytics, 28 Nov to 25 Dec 2026
most_used:
  - https://admin.cloud.microsoft
  - https://entra.microsoft.com
  - https://admin.cloud.microsoft/exchange#/homepage
  - https://intune.microsoft.com
  - https://portal.azure.com
  - https://admin.cloud.microsoft/sharepoint
  - https://admin.teams.microsoft.com
  - https://security.microsoft.com
  - https://purview.microsoft.com/
---
Welcome to this community driven project to list all of Microsoft's portals in one place. [Submit an issue](https://github.com/adamfowlerit/msportals.io/issues) for any amendments to these links. The home page (what you're looking at now) contains a list of all URLs from all sections. For free community tools, see [tools.msportals.io](https://tools.msportals.io/)

{% comment %} dedupe=true shows each URL once on this page (first group wins). US Gov is left out so its GCC / GCC High groups stay complete. {% endcomment %}
<script>showSavedLinksOnHome(document.currentScript)</script>

{% assign shown_urls = '|' %}
{% assign most_used_count = 0 %}
{% include mostused.html %}
{% include portal.html portal="admin" skip_group="Admin - Microsoft Trials" dedupe=true %}
{% include portal.html portal="ai" dedupe=true %}
{% include portal.html portal="user" dedupe=true %}
{% include portal.html portal="edu" dedupe=true %}
{% include portal.html portal="licensing" dedupe=true %}
{% include portal.html portal="us-govt" %}
{% include portal.html portal="china" dedupe=true %}
{% include portal.html portal="training" dedupe=true %}
{% include portal.html portal="consumer" dedupe=true %}
{% include portal.html portal="admin" only_group="Admin - Microsoft Trials" dedupe=true %}
The ![aka.ms button](.\images\akamsicon.png) icon is an aka.ms link - a Microsoft owned domain used for shortlinks.
