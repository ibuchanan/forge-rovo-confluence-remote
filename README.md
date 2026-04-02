# Confluence Remote Skill for Rovo (A Forge App)

[![Atlassian license](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)

This is an example [Forge](https://developer.atlassian.com/platform/forge/) app 
that provides a [Rovo](https://www.atlassian.com/software/rovo) agent & action 
for searching Confluence content on a remote site. 
The agent enables natural language access to remote Confluence documentation and resources using Confluence CQL.

# Usage

Ask the agent natural language questions 
to find content in the remote Confluence site. 
The agent uses Confluence CQL to search 
and returns matching page titles, content, and metadata.

Example prompts:
- "Search the remote Confluence for pages about Rovo"
- "Find documentation on Forge deployment"
- "Look up integration guides"

# Installation

1. Follow the instructions on [Example Apps](https://developer.atlassian.com/platform/forge/example-apps/) to copy, deploy, and install this Forge app.
1. Navigate to **Confluence Settings** (the gear/admin icon) and look for **Remote Confluence Connection** in the left navigation menu to configure the remote Confluence connection.
1. Open **Rovo** and start a conversation with the **Confluence Remote Agent**.

# Debugging

You can use the [`forge tunnel`](https://developer.atlassian.com/platform/forge/change-the-frontend-with-forge-ui/#set-up-tunneling) command to run your Forge app locally. 

# License

Copyright (c) 2026 Atlassian and others.
Apache 2.0 licensed, see [LICENSE](LICENSE) file.

[![From Atlassian](https://raw.githubusercontent.com/atlassian-internal/oss-assets/master/banner-cheers.png)](https://www.atlassian.com)
