# ADR 0004: Linux architectures, packaging, and verification

- Status: Accepted
- Date: 2026-12-17

## Context

Linux is the first release platform. Tauri uses WebKitGTK, and compatibility
depends on the build baseline, target distribution, architecture, graphics
session, and packaged dependencies. Building on Arch does not establish
compatibility with Debian, Ubuntu, Fedora, or ARM64 systems.

## Decision

### Architectures and formats

- Build x86_64 and aarch64 artifacts.
- Publish AppImage and Debian packages for both architectures.
- Defer RPM, Flatpak, Snap, and AUR packaging until after the first release.
- Build ARM64 in a native ARM64 environment or runner. Do not treat AppImage
  ARM64 generation as a transparent cross-build.

### Build baseline

- Use an older supported baseline that provides WebKitGTK 4.1, with Ubuntu
  22.04 and Debian 12 as the initial candidates.
- Pin the exact CI images and toolchain when the build pipeline is added.
- Avoid raising the glibc baseline accidentally by building only on a current
  rolling distribution.

### Verification matrix

At minimum, verify packaged artifacts on:

- Ubuntu 22.04 x86_64.
- Ubuntu 24.04 x86_64.
- Debian 12 x86_64.
- Ubuntu 22.04 or Debian 12 ARM64.
- A Fedora release supported at release time.
- Arch Linux as an additional rolling-release check, not as the compatibility
  baseline.
- Wayland and X11 where available.
- At least one real ARM64 machine or VM before publicly claiming ARM64
  support.

The final release notes list the exact tested versions rather than claiming
universal Linux compatibility.

### Packaging acceptance

For both architectures, install and run the actual AppImage and `.deb` and
verify:

- Application startup and file access.
- Markdown editing and preview.
- Fonts, clipboard, and keyboard shortcuts.
- Mermaid and mathematics rendering.
- Session recovery after forced termination.
- HTML export.
- Print/Save as PDF only if that feature is in the release.

macOS and Windows builds are not part of the first release gate.
