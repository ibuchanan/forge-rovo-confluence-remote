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

1. Use [this install link](https://developer.atlassian.com/console/install/e704b98d-eff1-4034-81db-6f4aaf743ba3?signature=AYABeOJcXAFYZ4u7G%2B%2BQYFvmpcMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4IOp8r3eKNYw8z2v%2FEq3%2FfvrZguoGsXpNSaDveR%2FF%2Fo0BueGyQGD3dMc1HNQHg0qEaAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDC9Sz6GcvZDMnqMyjQIBEIA7Kny%2F8rILoxm1QIB8RPzFnbLF7mlAb%2FIV%2FYJjJ4LTtFjgiPRTCgQ%2FDKBhRT0Fo0hebiwB73mr%2BrnAHW8AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHijmwVTMt6Oj3F%2B0%2B0cVrojrS8yZ9ktpdfDxqPMSIkvHAFGKDjxaOLod992OlxImCGDAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM7KyfB6wuknEieoiuAgEQgDtrJVMurJG4Hl%2F%2FHmfDJOqoqvEDKVcVEDkpVGd2CxL29%2Bg8GBncPEOzw2Xmh0auvidaCGnOl8HJcgf1hgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeLKa7Dfn9BgbXaQmJGrkKztjV4vrreTkqr7wGwhqIYs5ARvbrEdPFXiBRtmDK35ljpMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyI63SOWGm8DEk6rIsCARCAOxL944CPjxFY9S6NPKxc8%2FnDDWukHoUNQ2ZdtBhC0eLyTLx%2FYMe7jgCQcMPIuSBzQXHAf5XrkqbYTXmnAgAAAAAMAAAQAAAAAAAAAAAAAAAAAHD%2FxDuvpdDDDHn3ftmzrnz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIIZ1lp2kZCWzQrD%2FoNXdLIbxoxHvh9nhiVLRhmFX3YAgZ2MkiJ%2FP1A2LpQ%2F26%2BI7Ql3qUVGI9%2BTxIUc%2Bsta%2BIxYpw%3D&product=confluence).
Or follow the instructions on [Example Apps](https://developer.atlassian.com/platform/forge/example-apps/) 
to copy, deploy, and install this Forge app.
1. Navigate to **Confluence Settings** (the gear/admin icon) 
and look for **Remote Confluence Connection** in the left navigation menu 
to configure the remote Confluence connection.
1. Open **Rovo** and start a conversation with the **Confluence Remote Agent**.

# Debugging

You can use the [`forge tunnel`](https://developer.atlassian.com/platform/forge/change-the-frontend-with-forge-ui/#set-up-tunneling) command to run your Forge app locally. 

# License

Copyright (c) 2026 Atlassian and others.
Apache 2.0 licensed, see [LICENSE](LICENSE) file.

[![From Atlassian](https://raw.githubusercontent.com/atlassian-internal/oss-assets/master/banner-cheers.png)](https://www.atlassian.com)
