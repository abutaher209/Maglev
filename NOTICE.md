# One Downloader — fork notice

One Downloader is a modified fork of **Maglev** by Kaos (Kaos599),
originally at https://github.com/Kaos599/Maglev, based on commit `7148be4`.

Maglev is free software licensed under the **GNU General Public License
v3.0**; see [LICENSE](LICENSE). One Downloader is distributed under the
same GPL-3.0 licence. The original author's credit is kept in the app's
About screen ("Based on Maglev by Kaos") and in this notice.

Changes in this fork so far are a rebrand (name "One Downloader", Android
package `com.onedownloader`, `onedownloader://` scheme) and removal of the
original project's homepage, privacy, sponsor/donation, community and
self-update endpoints, which are disabled until the fork owner configures
his own. Internal module, engine and storage identifiers from upstream are
intentionally retained where renaming them would break the engine boundary.

Test builds are produced by the CI workflow on this fork; release signing
is configured by the fork owner.
