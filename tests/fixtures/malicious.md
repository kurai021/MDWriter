# Malicious Markdown fixture

This fixture must never execute active content.

<script>window.__mdwriter_xss = true;</script>

<img src="missing.png" onerror="window.__mdwriter_xss = true">

<a id="unsafe-link" href="javascript:window.__mdwriter_xss = true">unsafe link</a>

<a id="safe-link" href="https://example.com">safe external link</a>

<div onclick="window.__mdwriter_xss = true">event handler</div>

<a id="data-link" href="data:text/html,<script>alert(1)</script>">data URL</a>
