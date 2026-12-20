import type { PostType } from "./constants";

/** Starter Markdown for each content type, inserted from the editor toolbar. */
export const CONTENT_TEMPLATES: Record<PostType, string> = {
  ctf_writeup: `## Challenge Overview

| Field | Value |
| --- | --- |
| Platform | |
| Challenge | |
| Category | |
| Difficulty | |
| Date | |

## Challenge Description

> Paste or summarize the challenge description here.

## Tools Used

- 

## Enumeration

\`\`\`bash
nmap -sC -sV -oA scans/target TARGET_IP
\`\`\`

## Analysis

## Vulnerability Discovery

## Exploitation Methodology

1. 
2. 
3. 

## Flag / Solution

:::spoiler[Reveal flag]
\`FLAG{...}\`
:::

## Screenshots

<!-- Use the image button to insert screenshots from the media library -->

## Lessons Learned

- 

## References

- 
`,
  tutorial: `## Overview

What will the reader build or learn?

## Prerequisites

- 

## Step 1 — 

\`\`\`bash
\`\`\`

## Step 2 — 

## Step 3 — 

:::tip
Helpful hint for the reader.
:::

## Summary

## References

- 
`,
  note: `## Summary

## Commands

| Command | Description |
| --- | --- |
| \`\` | |

\`\`\`bash
\`\`\`

## Notes

- 
`,
  article: `## Introduction

## Background

## Analysis

## Mitigations

## Conclusion

## References

- 
`,
};
