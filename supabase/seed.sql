-- =============================================================================
-- DEMONSTRATION CONTENT — for local development and testing only.
-- Every post here has is_demo = true and a "[Demo]" title prefix.
-- Remove with: supabase/demo/remove-demo-content.sql
-- Nothing in this file describes real achievements of the site owner.
-- =============================================================================

insert into public.tags (name, slug) values
  ('xss', 'xss'),
  ('owasp', 'owasp'),
  ('nmap', 'nmap'),
  ('reconnaissance', 'reconnaissance'),
  ('hack-the-box', 'hack-the-box'),
  ('privilege-escalation', 'privilege-escalation'),
  ('linux', 'linux'),
  ('permissions', 'permissions'),
  ('wireshark', 'wireshark'),
  ('pcap', 'pcap'),
  ('demo', 'demo')
on conflict (slug) do nothing;

-- 1. Article ------------------------------------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, category_id, status, featured, reading_time, is_demo, published_at)
values (
  '[Demo] Understanding Cross-Site Scripting (XSS)',
  'demo-understanding-cross-site-scripting-xss',
  'What XSS is, the difference between reflected, stored and DOM-based variants, and the defenses that actually work.',
  $md$> **Demonstration post.** This content exists to exercise the platform and can be deleted.

## What is Cross-Site Scripting?

Cross-Site Scripting (XSS) happens when an application includes untrusted data in a page **without proper encoding or sanitization**, allowing an attacker to run JavaScript in a victim's browser in the context of the vulnerable origin.

## The three main types

| Type | Where the payload lives | Typical source |
| --- | --- | --- |
| Reflected | In the request (e.g. query string) | Search pages, error messages |
| Stored | Persisted on the server | Comments, profiles, posts |
| DOM-based | Processed entirely client-side | `location.hash`, `postMessage` |

### Reflected XSS

A vulnerable endpoint echoes a parameter back into HTML:

```python
@app.route("/search")
def search():
    q = request.args.get("q", "")
    return f"<p>Results for {q}</p>"  # vulnerable: no encoding
```

### Stored XSS

The payload is saved (for example in a blog comment) and served to every visitor. This is why this platform sanitizes every rendered Markdown document.

### DOM-based XSS

```javascript
// vulnerable: writes attacker-controlled data into the DOM as HTML
document.getElementById("greeting").innerHTML = location.hash.slice(1);
```

## Defenses

1. **Context-aware output encoding** — encode for HTML, attributes, JavaScript and URLs separately.
2. **Use safe APIs** — prefer `textContent` over `innerHTML`.
3. **Sanitize HTML** when rich content is required (e.g. with an allow-list sanitizer).
4. **Content Security Policy** as defense in depth.
5. **HttpOnly cookies** to limit session theft.

:::note
Frameworks like React encode text by default, but escape hatches such as `dangerouslySetInnerHTML` bypass that protection.
:::

## References

- [OWASP: Cross Site Scripting](https://owasp.org/www-community/attacks/xss/)
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
$md$,
  'article',
  (select id from public.categories where slug = 'web-security'),
  'published', true, 4, true, now() - interval '9 days'
);

-- 2. Tutorial -----------------------------------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, category_id, status, featured, reading_time, is_demo, published_at)
values (
  '[Demo] Introduction to Nmap Network Scanning',
  'demo-introduction-to-nmap-network-scanning',
  'A step-by-step introduction to host discovery, port scanning, service detection and NSE scripts with Nmap.',
  $md$> **Demonstration post.** Only scan systems you own or are explicitly authorized to test.

## Prerequisites

- A Linux machine with `nmap` installed
- A lab target you are authorized to scan (for example a local VM)

```bash
sudo apt install nmap
nmap --version
```

## Step 1 — Host discovery

```bash
nmap -sn 192.168.56.0/24
```

`-sn` disables port scanning and only reports which hosts are up.

## Step 2 — Port scanning

```bash
# Top 1000 TCP ports with a SYN scan
sudo nmap -sS 192.168.56.101

# All TCP ports
sudo nmap -p- --min-rate 1000 192.168.56.101
```

## Step 3 — Service and version detection

```bash
nmap -sV -sC -p 22,80,443 192.168.56.101
```

| Flag | Purpose |
| --- | --- |
| `-sV` | Probe open ports to determine service/version |
| `-sC` | Run the default NSE scripts |
| `-O` | OS detection |
| `-oA name` | Save output in all formats |

## Step 4 — NSE scripts

```bash
nmap --script http-title,http-headers -p 80 192.168.56.101
```

:::warning
Aggressive timing (`-T5`) and broad script categories can disrupt fragile services.
:::

## Further reading

- [Nmap Reference Guide](https://nmap.org/book/man.html)
$md$,
  'tutorial',
  (select id from public.categories where slug = 'network-security'),
  'published', true, 5, true, now() - interval '6 days'
);

-- 3. CTF writeup --------------------------------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, category_id, status, featured, reading_time, is_demo, ctf_platform, ctf_category, ctf_difficulty, published_at)
values (
  '[Demo] My First Hack The Box Writeup (Template Example)',
  'demo-my-first-hack-the-box-writeup',
  'A demonstration writeup for a fictional machine, showing the recommended writeup structure, commands and spoiler blocks.',
  $md$> **Demonstration post.** "DemoBox" is a fictional machine used to show the writeup format. This is not a real solve or achievement.

## Challenge Overview

| Field | Value |
| --- | --- |
| Platform | Hack The Box (fictional example) |
| Machine | DemoBox |
| Difficulty | Easy |
| OS | Linux |

## Challenge Description

A web server hosts an outdated file-sharing application. The goal is to obtain user and root access.

## Tools Used

- `nmap`
- `ffuf`
- `curl`
- `linpeas.sh`

## Enumeration

```bash
nmap -sC -sV -oA scans/demobox 10.10.10.10
```

```text
PORT   STATE SERVICE VERSION
22/tcp open  ssh     OpenSSH 8.9p1
80/tcp open  http    nginx 1.18.0
```

Directory brute forcing:

```bash
ffuf -u http://10.10.10.10/FUZZ -w /usr/share/wordlists/dirb/common.txt
```

## Analysis

The `/upload` endpoint accepted files based only on the client-supplied `Content-Type` header.

## Vulnerability Discovery

The server validated the MIME type but not the file contents or extension, leading to an unrestricted file upload.

## Exploitation Methodology

1. Upload a file with a spoofed `Content-Type: image/png`.
2. Locate the uploaded file under `/uploads/`.
3. Trigger it to obtain a foothold as `www-data`.

## Privilege Escalation

`sudo -l` showed a misconfigured entry allowing a backup script to run as root.

## Flag / Solution

:::spoiler[Reveal the (fictional) user flag]
`HTB{this_is_a_demo_flag_not_real}`
:::

## Lessons Learned

- Validate uploads server-side using content inspection, not headers.
- Review `sudo` rules for scripts that write to user-controlled paths.

## References

- [OWASP: Unrestricted File Upload](https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload)
$md$,
  'ctf_writeup',
  (select id from public.categories where slug = 'web-security'),
  'published', true, 4, true, 'hackthebox', 'web', 'easy', now() - interval '3 days'
);

-- 4. Note ---------------------------------------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, category_id, status, featured, reading_time, is_demo, published_at)
values (
  '[Demo] Understanding Linux File Permissions',
  'demo-understanding-linux-file-permissions',
  'Cheatsheet for rwx permissions, octal notation, chmod/chown, and special bits like SUID, SGID and the sticky bit.',
  $md$> **Demonstration post.**

## Permission triplets

```text
-rwxr-x--- 1 alice devs 4096 Jan 1 12:00 script.sh
 │└┬┘└┬┘└┬┘
 │ │  │  └── others
 │ │  └───── group
 │ └──────── owner
 └────────── file type
```

## Octal notation

| Octal | Symbolic | Meaning |
| --- | --- | --- |
| 7 | rwx | read, write, execute |
| 6 | rw- | read, write |
| 5 | r-x | read, execute |
| 4 | r-- | read only |
| 0 | --- | none |

## Common commands

```bash
chmod 750 script.sh        # rwxr-x---
chmod u+x,g-w file         # symbolic changes
chown alice:devs file      # change owner and group
umask 027                  # default mask for new files
```

## Special bits

| Bit | Octal | Effect |
| --- | --- | --- |
| SUID | 4000 | Executes with the file owner's privileges |
| SGID | 2000 | Executes with group privileges / inherits directory group |
| Sticky | 1000 | Only owners can delete files in a directory (e.g. `/tmp`) |

Find SUID binaries — a classic privilege-escalation check:

```bash
find / -perm -4000 -type f 2>/dev/null
```
$md$,
  'note',
  (select id from public.categories where slug = 'linux'),
  'published', false, 3, true, now() - interval '2 days'
);

-- 5. Article ------------------------------------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, category_id, status, featured, reading_time, is_demo, published_at)
values (
  '[Demo] Wireshark Packet Analysis Basics',
  'demo-wireshark-packet-analysis-basics',
  'Capture filters vs display filters, following streams, and spotting suspicious traffic in a PCAP.',
  $md$> **Demonstration post.**

## Capture filters vs display filters

- **Capture filters** (BPF syntax) decide what gets recorded: `tcp port 80`
- **Display filters** decide what is shown: `http.request.method == "POST"`

## Useful display filters

```text
ip.addr == 10.0.0.5
tcp.flags.syn == 1 && tcp.flags.ack == 0
dns.qry.name contains "example"
http.response.code >= 400
tls.handshake.type == 1
```

## Following a stream

Right-click a packet → **Follow → TCP Stream** to reconstruct a conversation.

## Command-line analysis with tshark

```bash
tshark -r capture.pcap -Y "http.request" -T fields -e ip.src -e http.host -e http.request.uri
```

## What to look for

1. Unusual ports or protocols
2. Repeated SYNs without completion (scans)
3. Cleartext credentials in HTTP, FTP or Telnet
4. Large outbound transfers at odd times
$md$,
  'article',
  (select id from public.categories where slug = 'network-security'),
  'published', false, 3, true, now() - interval '1 day'
);

-- A demo draft to verify draft privacy ---------------------------------------
insert into public.posts (title, slug, excerpt, content, post_type, status, reading_time, is_demo)
values (
  '[Demo] Unpublished Draft — Should Never Be Public',
  'demo-private-draft',
  'This draft exists to test that drafts are never visible to visitors.',
  'Secret draft content.',
  'article', 'draft', 1, true
);

-- Tag assignments ---------------------------------------------------------------
insert into public.post_tags (post_id, tag_id)
select p.id, t.id from public.posts p join public.tags t on t.slug = any (
  case p.slug
    when 'demo-understanding-cross-site-scripting-xss' then array['xss', 'owasp', 'demo']
    when 'demo-introduction-to-nmap-network-scanning' then array['nmap', 'reconnaissance', 'demo']
    when 'demo-my-first-hack-the-box-writeup' then array['hack-the-box', 'privilege-escalation', 'nmap', 'demo']
    when 'demo-understanding-linux-file-permissions' then array['linux', 'permissions', 'privilege-escalation', 'demo']
    when 'demo-wireshark-packet-analysis-basics' then array['wireshark', 'pcap', 'demo']
    else array[]::text[]
  end
)
where p.is_demo;
