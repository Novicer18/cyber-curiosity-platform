-- Default categories (safe to edit or delete from Admin → Categories).
insert into public.categories (name, slug, description) values
  ('Web Security', 'web-security', 'Web application vulnerabilities, attacks and defenses.'),
  ('Network Security', 'network-security', 'Protocols, scanning, traffic analysis and network defense.'),
  ('Linux', 'linux', 'Linux administration, internals and hardening.'),
  ('Cryptography', 'cryptography', 'Ciphers, hashing, protocols and cryptanalysis.'),
  ('Digital Forensics', 'digital-forensics', 'Evidence acquisition, artifact analysis and incident response.'),
  ('Reverse Engineering', 'reverse-engineering', 'Binary analysis, disassembly and debugging.'),
  ('Security Tools', 'security-tools', 'Usage guides and notes for security tooling.'),
  ('Programming', 'programming', 'Scripting and programming for security work.'),
  ('OSINT', 'osint', 'Open-source intelligence techniques.'),
  ('Malware Analysis', 'malware-analysis', 'Static and dynamic analysis of malicious software.')
on conflict (slug) do nothing;
