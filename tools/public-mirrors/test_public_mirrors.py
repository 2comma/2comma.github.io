#!/usr/bin/env python3
"""Fail-closed tests for the public YNWA and Team Status mirrors."""

from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from common import MirrorError, redact  # noqa: E402
from jsx_subset import iter_strings, parse_module, validate_tree  # noqa: E402
from prepare import prepare  # noqa: E402
from release import release  # noqa: E402
from sensitive import scan_text  # noqa: E402

YNWA_FIXTURE = HERE / "fixtures" / "ynwa-public"
TEAM_FIXTURE = HERE / "fixtures" / "team-status"
EXPECTED_YNWA = HERE / "fixtures" / "expected-ynwa"
EXPECTED_TEAM = HERE / "fixtures" / "expected-team"
EXTERNAL = [
    "https://team.twocommanews.com",
    "https://twocommanews.com",
    "https://read.twocommanews.com",
    "https://trade.twocommanews.com",
    "https://lfc.twocommanews.com",
    "https://proprulewatch.com",
    "https://journalcompare.com",
]
ORIGINAL_INDEX_SHA = "9c8f8b9690b077b25356db9569eff228c8bdd8225f31eb8834af9247104bdc3e"
GIT_ENV = {
    **os.environ,
    "GIT_AUTHOR_NAME": "public-mirrors-test",
    "GIT_AUTHOR_EMAIL": "public-mirrors-test@example.com",
    "GIT_COMMITTER_NAME": "public-mirrors-test",
    "GIT_COMMITTER_EMAIL": "public-mirrors-test@example.com",
}


def git(*args: str, cwd: Path) -> str:
    result = subprocess.run(
        ["git", "-C", str(cwd), *args],
        check=True,
        capture_output=True,
        text=True,
        env=GIT_ENV,
    )
    return result.stdout


class PrepareTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp(prefix="mirror-test-"))
        self.addCleanup(shutil.rmtree, self.tmp, True)

    def test_ynwa_rebase_preserves_external_links_and_bytes(self) -> None:
        out = self.tmp / "ynwa"
        notes = prepare("ynwa", str(YNWA_FIXTURE), str(out))
        self.assertTrue(any("prepared ynwa" in note for note in notes))
        page = (out / "index.html").read_text(encoding="utf-8")
        for url in EXTERNAL:
            self.assertIn(f'href="{url}"', page)
        self.assertIn('href="/ynwa/favicon.svg"', page)
        self.assertIn('src="/ynwa/avatars/gojo.png"', page)
        self.assertIn('src="icons/team.svg"', page)
        self.assertNotIn('href="/favicon.svg"', page)
        self.assertNotIn('href="/news/"', page)
        self.assertNotIn('href="/lfc/"', page)
        self.assertIn('href="#c"', (out / "icons" / "tcr.svg").read_text(encoding="utf-8"))
        for line in (HERE / "fixtures" / "ynwa-asset-sha256.txt").read_text().splitlines():
            digest, rel = line.split("  ", 1)
            payload = (out / rel).read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), digest, rel)
            self.assertEqual((YNWA_FIXTURE / rel).read_bytes(), payload)
        self.assertTrue((out / ".nojekyll").is_file())
        self.assertEqual((out / ".nojekyll").read_bytes(), b"")
        referenced = [
            "favicon.svg",
            "icons/team.svg",
            "icons/tcn.svg",
            "icons/tcr.svg",
            "icons/tct.svg",
            "icons/lfc.png",
            "icons/prw.svg",
            "icons/jc.svg",
            "avatars/gojo.png",
            "avatars/boa.png",
            "avatars/tobi.png",
            "avatars/l.png",
            "avatars/ace.png",
            "avatars/levi.png",
            "avatars/klopp.png",
            "avatars/morgans.png",
            "avatars/zen.png",
            "avatars/dr-eggbot.png",
        ]
        for rel in referenced:
            self.assertTrue((out / rel).is_file(), rel)
        self.assertEqual(
            hashlib.sha256((YNWA_FIXTURE / "index.html").read_bytes()).hexdigest(),
            ORIGINAL_INDEX_SHA,
        )

    def test_published_trees_match_prepare(self) -> None:
        """Prepared sites match the golden files shipped with this tool.

        The comparison is against fixtures/expected-*, not a parent checkout.
        YNWA binaries must stay byte-identical to the public source fixture.
        """
        ynwa_out = self.tmp / "ynwa"
        team_out = self.tmp / "team"
        prepare("ynwa", str(YNWA_FIXTURE), str(ynwa_out))
        prepare("team", str(TEAM_FIXTURE), str(team_out))
        produced = _files(ynwa_out)
        source = _files(YNWA_FIXTURE)
        self.assertEqual(set(produced), set(source) | {".nojekyll"})
        self.assertEqual(produced["index.html"], (EXPECTED_YNWA / "index.html").read_bytes())
        self.assertNotEqual(produced["index.html"], source["index.html"])
        self.assertEqual(produced[".nojekyll"], b"")
        for rel, data in source.items():
            if rel == "index.html":
                continue
            self.assertEqual(produced[rel], data, rel)
        self.assertEqual(_files(team_out), _files(EXPECTED_TEAM))
        self.assertIn(b"As of Thu Nov 5, 2026, 7:00 AM PT.", _files(team_out)["index.html"])

    def test_team_page_keeps_source_text_and_timestamp(self) -> None:
        out = self.tmp / "team"
        prepare("team", str(TEAM_FIXTURE), str(out))
        page = (out / "index.html").read_text(encoding="utf-8")
        names, tree = parse_module((TEAM_FIXTURE / "TeamStatus.tsx").read_text(encoding="utf-8"))
        validate_tree(names, tree)
        for literal in iter_strings(tree):
            self.assertIn(literal, page)
        self.assertIn("As of Thu Nov 5, 2026, 7:00 AM PT.", page)
        self.assertIn("the UPS shipment was expected Wed Nov 4.", page)
        self.assertIn("termination for the policy on Nov 2", page)
        self.assertIn("NY Life (still says awaiting approval though it's done)", page)
        self.assertIn("Sixteen open board rows are more than 2 days old.", page)
        self.assertIn("HPMOR ch01 v9, RR ch01 v2", page)
        self.assertIn("Delivered the high-quality Team TwoComma logo", page)
        self.assertNotIn("refreshed", page.lower())
        self.assertNotIn("cursor.com/canvas/", page)
        self.assertNotIn("grok/canvas", page)
        self.assertNotIn("<script", page.lower())
        self.assertIn('lang="en"', page)
        # Owner t420u: Team Status is excluded from search engines (meta only; Pages has no headers).
        self.assertIn('<meta name="robots" content="noindex,nofollow,noarchive">', page)
        self.assertIn("<table", page)
        self.assertIn('scope="col"', page)
        self.assertIn('scope="row"', page)
        for canvas_id in (
            "7160075c-3e2e-45e1-9e05-4a2b2a08f087",
            "b7dd82c4-7324-4829-9d67-68ba4fcb7147",
        ):
            self.assertNotIn(canvas_id, page)

    def test_unknown_targets_fail(self) -> None:
        for target in ("tcr", "tct", "team-twocomma", "news", "lfc", "canvas"):
            with self.assertRaises(MirrorError):
                prepare(target, str(YNWA_FIXTURE), str(self.tmp / target))

    def test_url_artifact_is_refused(self) -> None:
        with self.assertRaises(MirrorError):
            prepare("ynwa", "https://ynwa.twocommanews.com/", str(self.tmp / "out"))

    def test_ynwa_rejects_private_and_unsafe_paths(self) -> None:
        cases = {
            "tcr-dir": {"index.html": b"<html></html>", "tcr/page.html": b"private"},
            "team-dir": {"index.html": b"<html></html>", "team/index.html": b"canvas"},
            "worker": {"index.html": b"<html></html>", "_worker.js": b"export default {}"},
            "env": {"index.html": b"<html></html>", ".env": b"CLOUDFLARE_API_TOKEN=abc"},
            "zip-slip": {"../secrets.txt": b"nope", "index.html": b"<html></html>"},
            "secret-name": {"index.html": b"<html></html>", "passwords.html": b"x"},
        }
        for name, files in cases.items():
            archive = self.tmp / f"{name}.zip"
            _zip(archive, files)
            with self.assertRaises(MirrorError, msg=name):
                prepare("ynwa", str(archive), str(self.tmp / name))
            self.assertFalse((self.tmp / name / "index.html").exists(), name)

    def test_ynwa_strips_headers_and_rejects_missing_assets(self) -> None:
        archive = self.tmp / "headers.zip"
        _zip(
            archive,
            {
                "index.html": b"<!doctype html><title>YNWA</title>",
                "_headers": b"/*\n  Cache-Control: public\n",
                ".DS_Store": b"junk",
            },
        )
        out = self.tmp / "headers-out"
        notes = prepare("ynwa", str(archive), str(out))
        self.assertFalse((out / "_headers").exists())
        self.assertTrue(any("_headers" in note for note in notes))
        broken = self.tmp / "broken.zip"
        _zip(broken, {"index.html": b'<img src="icons/missing.svg">'})
        with self.assertRaises(MirrorError):
            prepare("ynwa", str(broken), str(self.tmp / "broken-out"))

    def test_team_fail_closed_cases(self) -> None:
        readme = (TEAM_FIXTURE / "README.md").read_text(encoding="utf-8")
        source = (TEAM_FIXTURE / "TeamStatus.tsx").read_text(encoding="utf-8")
        cases = {
            "policy": source.replace(
                "the policy",
                "policy number NYL-123456",
                1,
            ),
            "ups": source.replace(
                "the UPS shipment",
                "1Z999AA10123456784",
                1,
            ),
            "email": source.replace("Tobi", "tobi@example.com", 1),
            "long-id": source + "\naccount number 123456789\n",
            "token": source.replace("Zen", "ghp_abcdefghijklmnopqrstuvwxyz012345", 1),
            "grid": source.replace("<Text>", "<Grid>", 1).replace("</Text>", "</Grid>", 1),
            "comment": source.replace(
                "<Text>",
                "{/* do not drop this fact */}\n        <Text>",
                1,
            ),
            "unknown-prop": source.replace(
                "<Page ",
                '<Page sources={"this would have been dropped"} ',
                1,
            ),
            "wrong-title": source.replace('title="Team Status"', 'title="Team TwoComma"', 1),
        }
        for name, mutated in cases.items():
            bundle = self.tmp / name
            bundle.mkdir()
            (bundle / "TeamStatus.tsx").write_text(mutated, encoding="utf-8")
            (bundle / "README.md").write_text(readme, encoding="utf-8")
            with self.assertRaises(MirrorError, msg=name):
                prepare("team", str(bundle), str(self.tmp / f"{name}-out"))
            self.assertFalse((self.tmp / f"{name}-out" / "index.html").exists(), name)

    def test_team_rejects_other_canvas_and_extra_files(self) -> None:
        readme = (TEAM_FIXTURE / "README.md").read_text(encoding="utf-8")
        source = (TEAM_FIXTURE / "TeamStatus.tsx").read_text(encoding="utf-8")
        wrong = self.tmp / "wrong-canvas"
        wrong.mkdir()
        (wrong / "TeamStatus.tsx").write_text(source, encoding="utf-8")
        (wrong / "README.md").write_text(
            readme.replace(
                "7160075c-3e2e-45e1-9e05-4a2b2a08f087",
                "b7dd82c4-7324-4829-9d67-68ba4fcb7147",
            ),
            encoding="utf-8",
        )
        with self.assertRaises(MirrorError):
            prepare("team", str(wrong), str(self.tmp / "wrong-out"))
        extra = self.tmp / "extra"
        shutil.copytree(TEAM_FIXTURE, extra)
        (extra / "notes.txt").write_text("ignore me", encoding="utf-8")
        with self.assertRaises(MirrorError):
            prepare("team", str(extra), str(self.tmp / "extra-out"))

    def test_extra_table_cell_is_rendered(self) -> None:
        bundle = self.tmp / "extra-cell"
        bundle.mkdir()
        (bundle / "README.md").write_text(
            (TEAM_FIXTURE / "README.md").read_text(encoding="utf-8"),
            encoding="utf-8",
        )
        (bundle / "TeamStatus.tsx").write_text(
            textwrap.dedent(
                """\
                import { Page, Section, Table, Text } from "grok/canvas";
                export default function App() {
                  return (
                    <Page title="Team Status" summary="As of Thu Nov 5, 2026, 7:00 AM PT.">
                      <Section heading="Each bot" caption="Kept caption">
                        <Table columns={["Bot", "Working on"]} rows={[["Zen", "News", "EXTRA CELL"]]} />
                        <Text>Kept paragraph.</Text>
                      </Section>
                    </Page>
                  );
                }
                """
            ),
            encoding="utf-8",
        )
        out = self.tmp / "extra-out"
        prepare("team", str(bundle), str(out))
        page = (out / "index.html").read_text(encoding="utf-8")
        self.assertIn("EXTRA CELL", page)
        self.assertIn("Kept caption", page)
        self.assertIn("Kept paragraph.", page)
        self.assertEqual(page.count("<th "), 4)

    def test_sensitive_scanner_accepts_the_sanitized_fixture(self) -> None:
        scan_text(
            (TEAM_FIXTURE / "TeamStatus.tsx").read_text(encoding="utf-8"),
            "TeamStatus.tsx",
        )
        scan_text(
            (TEAM_FIXTURE / "README.md").read_text(encoding="utf-8"),
            "README.md",
            allow_canvas_provenance=True,
        )

    def test_redact_hides_embedded_credentials(self) -> None:
        raw = "push failed https://x-access-token:ghp_abcdefghijklmnopqrstuvwxyz@github.com/org/repo"
        cleaned = redact(raw)
        self.assertNotIn("ghp_", cleaned)
        self.assertNotIn("x-access-token", cleaned)
        self.assertIn("[redacted]", cleaned)


class ReleaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp(prefix="mirror-release-"))
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.bare = self.tmp / "bare.git"
        self.clone = self.tmp / "clone"
        subprocess.check_call(["git", "init", "--bare", "-b", "main", str(self.bare)], env=GIT_ENV)
        subprocess.check_call(["git", "clone", str(self.bare), str(self.clone)], env=GIT_ENV)
        (self.clone / "README.md").write_text("hub\n", encoding="utf-8")
        (self.clone / "news").mkdir()
        (self.clone / "news" / "keep.txt").write_text("news\n", encoding="utf-8")
        (self.clone / "lfc").mkdir()
        (self.clone / "lfc" / "keep.txt").write_text("lfc\n", encoding="utf-8")
        git("add", "--all", cwd=self.clone)
        git("commit", "-m", "base", cwd=self.clone)
        git("push", "origin", "HEAD:main", cwd=self.clone)

    def test_release_is_scoped_idempotent_and_retries(self) -> None:
        stage = self.tmp / "stage"
        prepare("team", str(TEAM_FIXTURE), str(stage))
        (self.clone / "DIRTY.txt").write_text("leave me\n", encoding="utf-8")
        other = self.tmp / "other"
        subprocess.check_call(["git", "clone", str(self.bare), str(other)], env=GIT_ENV)

        def before_push() -> None:
            (other / "news" / "keep.txt").write_text("news-updated\n", encoding="utf-8")
            git("add", "--all", cwd=other)
            git("commit", "-m", "TCN mirror: concurrent", cwd=other)
            git("push", "origin", "HEAD:main", cwd=other)

        message = release(
            "team",
            str(stage),
            str(self.clone),
            remote="origin",
            branch="main",
            before_push=before_push,
        )
        self.assertIn("pushed team", message)
        self.assertEqual((self.clone / "DIRTY.txt").read_text(encoding="utf-8"), "leave me\n")
        self.assertEqual(
            git("show", "origin/main:news/keep.txt", cwd=self.clone),
            "news-updated\n",
        )
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=self.clone), "lfc\n")
        self.assertIn("Team Status", git("show", "origin/main:team/index.html", cwd=self.clone))
        published = git("ls-tree", "-r", "--name-only", "origin/main", cwd=self.clone).splitlines()
        team_files = [line for line in published if line.startswith("team/")]
        self.assertIn("team/index.html", team_files)
        self.assertIn("team/.nojekyll", team_files)
        tip_names = [
            line
            for line in git(
                "diff", "--name-only", "origin/main~1", "origin/main", cwd=self.clone
            ).splitlines()
            if line
        ]
        self.assertTrue(tip_names)
        self.assertTrue(all(line.startswith("team/") for line in tip_names))
        again = release("team", str(stage), str(self.clone), remote="origin", branch="main")
        self.assertIn("no changes", again)
        self.assertEqual(
            git("rev-list", "--count", "origin/main", cwd=self.clone).strip(),
            "3",
        )

    def test_rebase_conflict_does_not_force_push(self) -> None:
        stage = self.tmp / "stage"
        prepare("team", str(TEAM_FIXTURE), str(stage))
        other = self.tmp / "other"
        subprocess.check_call(["git", "clone", str(self.bare), str(other)], env=GIT_ENV)

        def before_push() -> None:
            team = other / "team"
            team.mkdir()
            (team / "index.html").write_text("COMPETITOR\n", encoding="utf-8")
            git("add", "--all", cwd=other)
            git("commit", "-m", "other team", cwd=other)
            git("push", "origin", "HEAD:main", cwd=other)

        with self.assertRaises(MirrorError) as caught:
            release(
                "team",
                str(stage),
                str(self.clone),
                remote="origin",
                branch="main",
                before_push=before_push,
            )
        self.assertIn("conflicted", str(caught.exception))
        self.assertEqual(
            git("show", "origin/main:team/index.html", cwd=self.clone),
            "COMPETITOR\n",
        )
        self.assertNotIn("--force", str(caught.exception))

    def test_lock_timeout_publishes_nothing(self) -> None:
        import fcntl

        common = Path(git("rev-parse", "--git-common-dir", cwd=self.clone).strip())
        if not common.is_absolute():
            common = (self.clone / common).resolve()
        handle = open(common / "public-mirrors.lock", "a", encoding="utf-8")
        self.addCleanup(handle.close)
        fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        stage = self.tmp / "stage"
        prepare("team", str(TEAM_FIXTURE), str(stage))
        with self.assertRaises(MirrorError) as caught:
            release(
                "team",
                str(stage),
                str(self.clone),
                remote="origin",
                branch="main",
                lock_timeout=0,
            )
        self.assertIn("lock", str(caught.exception))
        self.assertNotIn("team/index.html", git("ls-tree", "-r", "--name-only", "origin/main", cwd=self.clone))


class HookTests(unittest.TestCase):
    def test_hook_and_sync_usage(self) -> None:
        hook = subprocess.run(
            [str(HERE / "integration-hook.sh")],
            capture_output=True,
            text=True,
        )
        self.assertEqual(hook.returncode, 2)
        self.assertIn("not installed", hook.stderr)
        sync = subprocess.run(
            [str(HERE / "sync.sh"), "canvas", str(YNWA_FIXTURE)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(sync.returncode, 1)
        self.assertIn("unknown target", sync.stderr)
        url = subprocess.run(
            [str(HERE / "sync.sh"), "ynwa", "https://example.com/site.zip"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(url.returncode, 1)
        env = os.environ.copy()
        env.pop("PUBLIC_MIRROR_REPO", None)
        unconfigured = subprocess.run(
            [str(HERE / "sync.sh"), "team", str(TEAM_FIXTURE)],
            capture_output=True,
            text=True,
            env=env,
        )
        self.assertEqual(unconfigured.returncode, 3)
        self.assertIn("nothing was published", unconfigured.stderr)
        self.assertIn("prepared team", unconfigured.stdout + unconfigured.stderr)
        ynwa = subprocess.run(
            [str(HERE / "sync.sh"), "ynwa", str(YNWA_FIXTURE)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(ynwa.returncode, 1)
        self.assertIn("dashboard", ynwa.stderr)
        for blocked, needle in (
            ("read", "Read"),
            ("trade", "Trade"),
            ("team-twocomma", "Team TwoComma"),
        ):
            result = subprocess.run(
                [str(HERE / "sync.sh"), blocked, str(TEAM_FIXTURE)],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 1, blocked)
            self.assertIn(needle, result.stderr, blocked)
            with self.assertRaises(MirrorError):
                prepare(blocked, str(TEAM_FIXTURE), str(HERE / "fixtures" / f"must-not-write-{blocked}"))
            self.assertFalse((HERE / "fixtures" / f"must-not-write-{blocked}").exists())
        hook_ynwa = subprocess.run(
            [str(HERE / "integration-hook.sh"), "ynwa", str(YNWA_FIXTURE)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(hook_ynwa.returncode, 1)
        self.assertIn("dashboard", hook_ynwa.stderr)

    def test_sources_do_not_reset_force_or_poll(self) -> None:
        blobs = []
        for path in HERE.iterdir():
            if path.name == "test_public_mirrors.py":
                continue
            if path.suffix in {".py", ".sh"}:
                blobs.append(path.read_text(encoding="utf-8"))
        text = "\n".join(blobs)
        for banned in (
            "reset --hard",
            "push --force",
            "push -f",
            "+HEAD",
            "pages/builds",
            "sleep 30",
            "GH_TOKEN",
            "GITHUB_TOKEN",
            "CLOUDFLARE_API_TOKEN",
        ):
            self.assertNotIn(banned, text)

    def test_protected_repository_paths_are_untouched(self) -> None:
        """A release into a disposable checkout must not rewrite news, lfc, or the hub."""
        tmp = Path(tempfile.mkdtemp(prefix="protected-repo-"))
        self.addCleanup(shutil.rmtree, tmp, True)
        bare = tmp / "bare.git"
        clone = tmp / "clone"
        subprocess.check_call(["git", "init", "--bare", "-b", "main", str(bare)], env=GIT_ENV)
        subprocess.check_call(["git", "clone", str(bare), str(clone)], env=GIT_ENV)
        (clone / "news").mkdir()
        (clone / "news" / "keep.txt").write_text("news-body\n", encoding="utf-8")
        (clone / "lfc").mkdir()
        (clone / "lfc" / "keep.txt").write_text("lfc-body\n", encoding="utf-8")
        (clone / "index.html").write_text("<h1>hub</h1>\n", encoding="utf-8")
        (clone / "README.md").write_text("readme\n", encoding="utf-8")
        (clone / "favicon.svg").write_text("<svg></svg>\n", encoding="utf-8")
        (clone / "icons").mkdir()
        (clone / "icons" / "jc.svg").write_text("<svg></svg>\n", encoding="utf-8")
        git("add", "--all", cwd=clone)
        git("commit", "-m", "base", cwd=clone)
        git("push", "origin", "HEAD:main", cwd=clone)
        (clone / "index.html").write_text("<h1>dirty local edit</h1>\n", encoding="utf-8")
        stage = tmp / "stage"
        prepare("team", str(TEAM_FIXTURE), str(stage))
        release("team", str(stage), str(clone), remote="origin", branch="main")
        self.assertEqual((clone / "index.html").read_text(encoding="utf-8"), "<h1>dirty local edit</h1>\n")
        self.assertEqual((clone / "news" / "keep.txt").read_text(encoding="utf-8"), "news-body\n")
        self.assertEqual((clone / "lfc" / "keep.txt").read_text(encoding="utf-8"), "lfc-body\n")
        self.assertEqual((clone / "README.md").read_text(encoding="utf-8"), "readme\n")
        self.assertEqual((clone / "favicon.svg").read_text(encoding="utf-8"), "<svg></svg>\n")
        self.assertEqual((clone / "icons" / "jc.svg").read_text(encoding="utf-8"), "<svg></svg>\n")
        published = git(
            "diff",
            "--name-only",
            "origin/main~1",
            "origin/main",
            "--",
            "news",
            "lfc",
            "index.html",
            "README.md",
            "favicon.svg",
            "icons",
            cwd=clone,
        )
        self.assertEqual(published.strip(), "")
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news-body\n")
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=clone), "lfc-body\n")
        self.assertEqual(git("show", "origin/main:index.html", cwd=clone), "<h1>hub</h1>\n")
        self.assertIn("Team Status", git("show", "origin/main:team/index.html", cwd=clone))


class CanonicalTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp(prefix="ynwa-canonical-"))
        self.addCleanup(shutil.rmtree, self.tmp, True)

    def test_pages_redirect_and_duplicate_publish_is_refused(self) -> None:
        from ynwa_redirect import REDIRECT_HTML, ROOT_URL

        page = (HERE / "fixtures" / "ynwa-redirect" / "index.html").read_bytes()
        self.assertEqual(page, REDIRECT_HTML)
        text = page.decode("utf-8")
        self.assertEqual(text.count(ROOT_URL), 3)
        self.assertIn(f'content="0; url={ROOT_URL}"', text)
        self.assertIn(f'rel="canonical" href="{ROOT_URL}"', text)
        self.assertIn(f'<a href="{ROOT_URL}">YNWA</a>', text)
        self.assertNotIn("avatars/", text)
        self.assertNotIn("<script", text.lower())
        bare = self.tmp / "bare.git"
        clone = self.tmp / "clone"
        subprocess.check_call(["git", "init", "--bare", "-b", "main", str(bare)], env=GIT_ENV)
        subprocess.check_call(["git", "clone", str(bare), str(clone)], env=GIT_ENV)
        (clone / "README.md").write_text("hub\n", encoding="utf-8")
        (clone / "news").mkdir()
        (clone / "news" / "keep.txt").write_text("news\n", encoding="utf-8")
        (clone / "lfc").mkdir()
        (clone / "lfc" / "keep.txt").write_text("lfc\n", encoding="utf-8")
        git("add", "--all", cwd=clone)
        git("commit", "-m", "base", cwd=clone)
        git("push", "origin", "HEAD:main", cwd=clone)
        stage = self.tmp / "full-site"
        prepare("ynwa", str(YNWA_FIXTURE), str(stage))
        with self.assertRaises(MirrorError) as caught:
            release("ynwa", str(stage), str(clone), remote="origin", branch="main")
        self.assertIn("duplicate YNWA content", str(caught.exception))
        self.assertNotIn("ynwa/", git("ls-tree", "-r", "--name-only", "origin/main", cwd=clone))
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=clone), "lfc\n")

    def test_unrelated_root_files_survive_and_unexpected_root_input_is_rejected(self) -> None:
        from release import release_root
        from root_ownership import is_owned
        from ynwa_prepare import prepare_root_hub
        from ynwa_redirect import REDIRECT_HTML

        for rel in ("unrelated.html", "custom.css", "robots.txt", "other.png", "CNAME"):
            self.assertFalse(is_owned(rel), rel)
        for rel in ("icons/notes.txt", "avatars/nested/gojo.png", "avatars/secret.env"):
            self.assertFalse(is_owned(rel), rel)
        for rel in ("index.html", "favicon.svg", "team-logo.svg", "icons/retired.svg", "avatars/gojo.png"):
            self.assertTrue(is_owned(rel), rel)

        bare = self.tmp / "bare.git"
        clone = self.tmp / "existing"
        subprocess.check_call(["git", "init", "--bare", "-b", "main", str(bare)], env=GIT_ENV)
        subprocess.check_call(["git", "clone", str(bare), str(clone)], env=GIT_ENV)
        unrelated = {
            "unrelated.html": b"<p>leave</p>\n",
            "custom.css": b"body{}\n",
            "robots.txt": b"User-agent: *\n",
            "other.png": b"\x89PNG-unrelated",
            "icons/notes.txt": b"not an icon\n",
        }
        (clone / "icons").mkdir()
        (clone / "icons" / "retired.svg").write_text("<svg>old</svg>\n", encoding="utf-8")
        for rel, data in unrelated.items():
            path = clone.joinpath(*rel.split("/"))
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        (clone / "news").mkdir()
        (clone / "news" / "keep.txt").write_text("news\n", encoding="utf-8")
        (clone / "lfc").mkdir()
        (clone / "lfc" / "keep.txt").write_text("lfc\n", encoding="utf-8")
        (clone / "team").mkdir()
        (clone / "team" / "keep.txt").write_text("team\n", encoding="utf-8")
        (clone / "tools").mkdir()
        (clone / "tools" / "keep.txt").write_text("tools\n", encoding="utf-8")
        (clone / "ynwa").mkdir()
        (clone / "ynwa" / "index.html").write_bytes(REDIRECT_HTML)
        git("add", "--all", cwd=clone)
        git("commit", "-m", "base", cwd=clone)
        git("push", "origin", "HEAD:main", cwd=clone)

        from hub_links import rewrite_root_hub_links

        stage = self.tmp / "root-stage"
        before = (YNWA_FIXTURE / "index.html").read_bytes()
        prepare_root_hub(str(YNWA_FIXTURE), str(stage))
        self.assertEqual((YNWA_FIXTURE / "index.html").read_bytes(), before)
        self.assertEqual(
            (stage / "index.html").read_text(encoding="utf-8"),
            rewrite_root_hub_links(before.decode("utf-8")),
        )
        self.assertEqual(
            (stage / "avatars" / "gojo.png").read_bytes(),
            (YNWA_FIXTURE / "avatars" / "gojo.png").read_bytes(),
        )
        release_root(str(stage), str(clone), remote="origin", branch="main")
        self._assert_unrelated_survived(clone, unrelated)
        self.assertNotIn("icons/retired.svg", git("ls-tree", "-r", "--name-only", "origin/main", cwd=clone))
        from hub_links import rewrite_root_hub_links

        self.assertEqual(
            git("show", "origin/main:index.html", cwd=clone),
            rewrite_root_hub_links((YNWA_FIXTURE / "index.html").read_text(encoding="utf-8")),
        )
        self.assertEqual(git("show", "origin/main:ynwa/index.html", cwd=clone).encode("utf-8"), REDIRECT_HTML)
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=clone), "lfc\n")
        self.assertEqual(git("show", "origin/main:team/keep.txt", cwd=clone), "team\n")
        self.assertEqual(git("show", "origin/main:tools/keep.txt", cwd=clone), "tools\n")

        edited = self.tmp / "edited"
        shutil.copytree(YNWA_FIXTURE, edited)
        text = (edited / "index.html").read_text(encoding="utf-8")
        (edited / "index.html").write_text(text.replace("You'll Never Walk Alone", "You'll Never Walk Alone <!-- later -->", 1), encoding="utf-8")
        later = self.tmp / "later-stage"
        prepare_root_hub(str(edited), str(later))
        release_root(str(later), str(clone), remote="origin", branch="main")
        updated = git("show", "origin/main:index.html", cwd=clone)
        self.assertIn("later", updated)
        self.assertIn('href="/team/"', updated)
        self.assertIn('href="/news/"', updated)
        self.assertIn('href="/lfc/"', updated)
        self.assertIn('href="https://read.twocommanews.com"', updated)
        self.assertIn('href="https://trade.twocommanews.com"', updated)
        self.assertNotIn('href="/read/"', updated)
        self.assertNotIn('href="/trade/"', updated)
        self.assertNotIn("https://twocommanews.com", updated)
        self.assertIn("icons/prw.svg", git("ls-tree", "-r", "--name-only", "origin/main", cwd=clone))
        self._assert_unrelated_survived(clone, unrelated)
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")
        self.assertEqual(git("show", "origin/main:ynwa/index.html", cwd=clone).encode("utf-8"), REDIRECT_HTML)

        rejected = self.tmp / "rejected"
        shutil.copytree(YNWA_FIXTURE, rejected)
        (rejected / "robots.txt").write_text("User-agent: *\n", encoding="utf-8")
        with self.assertRaises(MirrorError) as caught:
            prepare_root_hub(str(rejected), str(self.tmp / "rejected-out"))
        self.assertIn("robots.txt", str(caught.exception))
        self.assertFalse((self.tmp / "rejected-out").exists())
        self.assertEqual((clone / "robots.txt").read_bytes(), unrelated["robots.txt"])
        self.assertIn("later", git("show", "origin/main:index.html", cwd=clone))

    def _assert_unrelated_survived(self, clone: Path, unrelated: dict[str, bytes]) -> None:
        for rel, data in unrelated.items():
            published = subprocess.check_output(
                ["git", "-C", str(clone), "show", f"origin/main:{rel}"],
                env=GIT_ENV,
            )
            self.assertEqual(published, data, rel)
            self.assertEqual(clone.joinpath(*rel.split("/")).read_bytes(), data, rel)

    def test_root_hub_maps_five_sites_without_changing_canonical_source(self) -> None:
        from hub_links import map_mirror_url, rewrite_root_hub_links
        from ynwa_canonical import package_dist
        from ynwa_prepare import prepare_root_hub

        source = (YNWA_FIXTURE / "index.html").read_bytes()
        self.assertEqual(
            map_mirror_url("https://twocommanews.com/zh-hans/day/2026-11-05.html"),
            "/news/zh-hans/day/2026-11-05.html",
        )
        self.assertEqual(map_mirror_url("https://team.twocommanews.com"), "/team/")
        self.assertEqual(map_mirror_url("https://lfc.twocommanews.com/fixtures/"), "/lfc/fixtures/")
        self.assertEqual(map_mirror_url("https://car.twocommanews.com/"), "/car/")
        self.assertEqual(map_mirror_url("https://car.twocommanews.com"), "/car/")
        self.assertEqual(map_mirror_url("https://chart.twocommanews.com"), "/chart/")
        self.assertEqual(map_mirror_url("https://chart.twocommanews.com/"), "/chart/")
        self.assertEqual(map_mirror_url("https://learn.twocommanews.com/"), "/learn/")
        self.assertEqual(map_mirror_url("https://learn.twocommanews.com"), "/learn/")
        self.assertEqual(map_mirror_url("https://read.twocommanews.com"), "https://read.twocommanews.com")
        self.assertEqual(map_mirror_url("https://trade.twocommanews.com/briefs/1"), "https://trade.twocommanews.com/briefs/1")
        self.assertEqual(map_mirror_url("https://proprulewatch.com"), "https://proprulewatch.com")
        stage = self.tmp / "root"
        prepare_root_hub(str(YNWA_FIXTURE), str(stage))
        self.assertEqual((YNWA_FIXTURE / "index.html").read_bytes(), source)
        page = (stage / "index.html").read_text(encoding="utf-8")
        self.assertEqual(page, rewrite_root_hub_links(source.decode("utf-8")))
        for local in ("/team/", "/news/", "/lfc/"):
            self.assertIn(f'href="{local}"', page)
        self.assertNotIn('href="/read/"', page)
        self.assertNotIn('href="/trade/"', page)
        self.assertNotIn("https://team.twocommanews.com", page)
        self.assertNotIn('href="https://twocommanews.com"', page)
        self.assertIn('href="https://read.twocommanews.com"', page)
        self.assertIn('href="https://trade.twocommanews.com"', page)
        self.assertNotIn("https://lfc.twocommanews.com", page)
        self.assertIn('href="https://proprulewatch.com"', page)
        self.assertIn('href="https://journalcompare.com"', page)
        for rel in ("favicon.svg", "team-logo.svg", "avatars/gojo.png", "icons/tcr.svg", "icons/lfc.png"):
            self.assertEqual((stage / rel).read_bytes(), (YNWA_FIXTURE / rel).read_bytes(), rel)
        packaged = package_dist(str(YNWA_FIXTURE), str(self.tmp / "canonical.zip"))
        self.assertIn("not deployed", packaged)
        import zipfile
        with zipfile.ZipFile(self.tmp / "canonical.zip") as archive:
            packed = archive.read("index.html")
        self.assertEqual(packed, source)

    def test_baseline_digest_is_the_recovered_zip(self) -> None:
        from ynwa_canonical import load_baseline

        digest, files = load_baseline()
        self.assertEqual(
            digest,
            "a9661e6fac7c9ddb71297db464655201caf942a63f024743387ebfa5747b718c",
        )
        self.assertEqual(len(files), 21)
        self.assertEqual(
            files["index.html"],
            "9c8f8b9690b077b25356db9569eff228c8bdd8225f31eb8834af9247104bdc3e",
        )

    def test_restore_is_absent_only_and_digest_locked(self) -> None:
        from ynwa_canonical import package_dist, restore_dist

        dist = self.tmp / "src"
        shutil.copytree(YNWA_FIXTURE, dist)
        archive = self.tmp / "known.zip"
        packaged = package_dist(str(dist), str(archive))
        digest = packaged.split("sha256=", 1)[1].split()[0]
        before = _files(dist)
        hub = self.tmp / "ynwa-hub"
        hub.mkdir()
        (hub / "KEEP.txt").write_text("backup\n", encoding="utf-8")
        occupied = hub / "dist"
        occupied.mkdir()
        (occupied / "index.html").write_text("leave me\n", encoding="utf-8")
        with self.assertRaises(MirrorError):
            restore_dist(str(archive), str(occupied), expected_sha256=digest)
        self.assertEqual((occupied / "index.html").read_text(encoding="utf-8"), "leave me\n")
        self.assertEqual((hub / "KEEP.txt").read_text(encoding="utf-8"), "backup\n")
        fresh = self.tmp / "fresh-hub" / "dist"
        with self.assertRaises(MirrorError):
            restore_dist(str(archive), str(fresh), expected_sha256="0" * 64)
        self.assertFalse(fresh.exists())
        message = restore_dist(str(archive), str(fresh), expected_sha256=digest)
        self.assertIn("restored 21", message)
        self.assertEqual(_files(fresh), before)
        with self.assertRaises(MirrorError):
            restore_dist(str(archive), str(fresh), expected_sha256=digest)
        self.assertEqual(_files(fresh), before)
        cli = subprocess.run(
            [
                sys.executable,
                str(HERE / "ynwa_canonical.py"),
                "restore",
                "--zip",
                str(archive),
                "--dest",
                str(self.tmp / "cli-dest"),
            ],
            capture_output=True,
            text=True,
        )
        self.assertEqual(cli.returncode, 1)
        self.assertIn("known public ZIP", cli.stderr)
        self.assertFalse((self.tmp / "cli-dest").exists())

    def test_package_does_not_deploy_or_modify_dist(self) -> None:
        from ynwa_canonical import package_dist

        dist = self.tmp / "dist"
        shutil.copytree(YNWA_FIXTURE, dist)
        before = _files(dist)
        archive = self.tmp / "ynwa-deploy.zip"
        message = package_dist(str(dist), str(archive))
        self.assertIn("not deployed", message)
        self.assertEqual(_files(dist), before)
        self.assertFalse((self.tmp / "ynwa-dashboard-confirmed.json").exists())
        extra = self.tmp / "extra-dist"
        shutil.copytree(YNWA_FIXTURE, extra)
        (extra / "secrets.env").write_text("token=abc\n", encoding="utf-8")
        with self.assertRaises(MirrorError):
            package_dist(str(extra), str(self.tmp / "nope.zip"))
        self.assertFalse((self.tmp / "nope.zip").exists())
        linked = self.tmp / "linked"
        shutil.copytree(YNWA_FIXTURE, linked)
        (linked / "avatars" / "ace.png").unlink()
        (linked / "avatars" / "ace.png").symlink_to(linked / "favicon.svg")
        with self.assertRaises(MirrorError):
            package_dist(str(linked), str(self.tmp / "linked.zip"))

    def test_changed_zip_is_not_mirrored_and_existing_clone_is_used(self) -> None:
        from ynwa_canonical import confirm_dashboard, mirror_confirmed, package_dist

        install = self.tmp / "public-mirrors"
        shutil.copytree(
            HERE,
            install,
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc"),
        )
        self.assertFalse((install / ".git").exists())
        dist = self.tmp / "dist"
        shutil.copytree(YNWA_FIXTURE, dist)
        archive = self.tmp / "ynwa-deploy.zip"
        packaged = subprocess.run(
            [
                sys.executable,
                str(install / "ynwa_canonical.py"),
                "package",
                "--dist",
                str(dist),
                "--out",
                str(archive),
            ],
            cwd=self.tmp,
            check=True,
            capture_output=True,
            text=True,
        )
        digest = packaged.stdout.split("sha256=", 1)[1].split()[0]
        bare = self.tmp / "bare.git"
        clone = self.tmp / "existing-clone"
        subprocess.check_call(["git", "init", "--bare", "-b", "main", str(bare)], env=GIT_ENV)
        subprocess.check_call(["git", "clone", str(bare), str(clone)], env=GIT_ENV)
        (clone / "news").mkdir()
        (clone / "news" / "keep.txt").write_text("news\n", encoding="utf-8")
        (clone / "lfc").mkdir()
        (clone / "lfc" / "keep.txt").write_text("lfc\n", encoding="utf-8")
        git("add", "--all", cwd=clone)
        git("commit", "-m", "base", cwd=clone)
        git("push", "origin", "HEAD:main", cwd=clone)
        marker = self.tmp / "confirmed.json"
        with self.assertRaises(MirrorError):
            confirm_dashboard(
                str(archive),
                "1ad77aca",
                str(marker),
                confirm=False,
                digest=digest,
            )
        confirm_dashboard(
            str(archive),
            "1ad77aca",
            str(marker),
            confirm=True,
            digest=digest,
        )
        archive.write_bytes(archive.read_bytes() + b"\nchanged")
        with self.assertRaises(MirrorError) as caught:
            mirror_confirmed(str(marker), str(clone))
        self.assertIn("changed after confirmation", str(caught.exception))
        self.assertNotIn(
            "ynwa/index.html",
            git("ls-tree", "-r", "--name-only", "origin/main", cwd=clone),
        )
        archive.write_bytes(Path(self.tmp / "ynwa-deploy.zip").read_bytes())
        # The mutated bytes are what is on disk. Rebuild the original ZIP.
        package_dist(str(dist), str(archive))
        rebuilt = archive.read_bytes()
        # Confirmation still names the first digest, so the rebuilt file must match it.
        self.assertEqual(hashlib.sha256(rebuilt).hexdigest(), digest)
        missing = subprocess.run(
            [
                sys.executable,
                str(install / "ynwa_canonical.py"),
                "mirror-confirmed",
                "--marker",
                str(marker),
                "--repo",
                str(self.tmp / "does-not-exist"),
            ],
            cwd=self.tmp,
            capture_output=True,
            text=True,
        )
        self.assertEqual(missing.returncode, 1)
        self.assertIn("does not create a clone", missing.stderr)
        self.assertFalse((self.tmp / "does-not-exist").exists())
        from ynwa_redirect import REDIRECT_HTML

        (clone / "ynwa").mkdir()
        (clone / "ynwa" / "index.html").write_bytes(REDIRECT_HTML)
        (clone / "icons").mkdir()
        (clone / "icons" / "retired.svg").write_text("<svg></svg>\n", encoding="utf-8")
        (clone / "team").mkdir()
        (clone / "team" / "keep.txt").write_text("team\n", encoding="utf-8")
        (clone / "tools").mkdir()
        (clone / "tools" / "keep.txt").write_text("tools\n", encoding="utf-8")
        git("add", "--all", cwd=clone)
        git("commit", "-m", "legacy root and redirect", cwd=clone)
        git("push", "origin", "HEAD:main", cwd=clone)
        mirrored = subprocess.run(
            [
                sys.executable,
                str(install / "ynwa_canonical.py"),
                "mirror-confirmed",
                "--marker",
                str(marker),
                "--repo",
                str(clone),
            ],
            cwd=self.tmp,
            check=True,
            capture_output=True,
            text=True,
        )
        self.assertIn("site root", mirrored.stdout)
        self.assertIn("was not replaced with a duplicate", mirrored.stdout)
        from hub_links import rewrite_root_hub_links

        root_page = git("show", "origin/main:index.html", cwd=clone)
        source_page = (YNWA_FIXTURE / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="https://twocommanews.com"', source_page)
        self.assertEqual(root_page, rewrite_root_hub_links(source_page))
        self.assertIn('src="/avatars/gojo.png"', root_page)
        self.assertNotIn('src="/ynwa/avatars/gojo.png"', root_page)
        remote_png = subprocess.check_output(
            ["git", "-C", str(clone), "show", "origin/main:avatars/gojo.png"],
            env=GIT_ENV,
        )
        self.assertEqual(remote_png, (YNWA_FIXTURE / "avatars" / "gojo.png").read_bytes())
        redirect = git("show", "origin/main:ynwa/index.html", cwd=clone)
        self.assertEqual(redirect.encode("utf-8"), REDIRECT_HTML)
        self.assertNotEqual(redirect, root_page)
        names = git("ls-tree", "-r", "--name-only", "origin/main", cwd=clone)
        self.assertNotIn("icons/retired.svg", names)
        self.assertNotIn("ynwa/avatars/", names)
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=clone), "lfc\n")
        self.assertEqual(git("show", "origin/main:team/keep.txt", cwd=clone), "team\n")
        self.assertEqual(git("show", "origin/main:tools/keep.txt", cwd=clone), "tools\n")
        self.assertNotIn("Cloning", mirrored.stderr + mirrored.stdout)
        edited = self.tmp / "edited-dist"
        shutil.copytree(dist, edited)
        page = (edited / "index.html").read_text(encoding="utf-8")
        page = page.replace("You'll Never Walk Alone", "You'll Never Walk Alone <!-- hub-update -->", 1)
        (edited / "index.html").write_text(page, encoding="utf-8")
        edited_msg = package_dist(str(edited), str(archive))
        edited_digest = edited_msg.split("sha256=", 1)[1].split()[0]
        self.assertNotEqual(edited_digest, digest)
        with self.assertRaises(MirrorError) as stale:
            mirror_confirmed(str(marker), str(clone))
        self.assertIn("changed after confirmation", str(stale.exception))
        self.assertNotIn("hub-update", git("show", "origin/main:index.html", cwd=clone))
        confirm_dashboard(
            str(archive),
            "1ad77acb",
            str(marker),
            confirm=True,
            digest=edited_digest,
        )
        mirror_confirmed(str(marker), str(clone))
        updated = git("show", "origin/main:index.html", cwd=clone)
        self.assertIn("hub-update", updated)
        for local in ('href="/team/"', 'href="/news/"', 'href="/lfc/"'):
            self.assertIn(local, updated)
        self.assertIn('href="https://read.twocommanews.com"', updated)
        self.assertIn('href="https://trade.twocommanews.com"', updated)
        self.assertNotIn('href="/read/"', updated)
        self.assertNotIn('href="/trade/"', updated)
        self.assertNotIn('href="https://twocommanews.com"', updated)
        self.assertIn('href="https://proprulewatch.com"', updated)
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")
        self.assertEqual(git("show", "origin/main:lfc/keep.txt", cwd=clone), "lfc\n")
        self.assertEqual(git("show", "origin/main:team/keep.txt", cwd=clone), "team\n")
        unsafe = self.tmp / "unsafe.zip"
        _zip(
            unsafe,
            {
                "index.html": (YNWA_FIXTURE / "index.html").read_bytes(),
                "news/pwn.html": b"nope",
            },
        )
        with self.assertRaises(MirrorError):
            prepare_root = __import__("ynwa_prepare", fromlist=["prepare_root_hub"]).prepare_root_hub
            prepare_root(str(unsafe), str(self.tmp / "unsafe-out"))
        self.assertFalse((self.tmp / "unsafe-out").exists())
        self.assertEqual(git("show", "origin/main:news/keep.txt", cwd=clone), "news\n")

    def test_sources_do_not_clone_or_call_cloudflare(self) -> None:
        blobs = []
        for path in HERE.iterdir():
            if path.name == "test_public_mirrors.py":
                continue
            if path.suffix in {".py", ".sh"}:
                blobs.append(path.read_text(encoding="utf-8"))
        text = "\n".join(blobs)
        self.assertNotIn("git clone", text)
        self.assertNotIn("npx wrangler", text.lower())
        self.assertNotIn("wrangler pages", text.lower())
        self.assertNotIn("api.cloudflare.com", text.lower())
        self.assertNotIn("urllib.request", text)
        self.assertNotIn("bc-ecf508e0", text)

    def test_public_trees_have_no_unsanitized_identifiers(self) -> None:
        """Scan shipped fixtures and the sites prepare() emits from them.

        This does not walk parent directories. An install under /workspace must
        not read an unrelated /workspace/team tree.
        """
        from sensitive import scan_bytes, scan_text

        stage = Path(tempfile.mkdtemp(prefix="scan-stage-"))
        self.addCleanup(shutil.rmtree, stage, True)
        prepare("ynwa", str(YNWA_FIXTURE), str(stage / "ynwa"))
        prepare("team", str(TEAM_FIXTURE), str(stage / "team"))
        roots = [
            YNWA_FIXTURE,
            TEAM_FIXTURE,
            EXPECTED_YNWA,
            EXPECTED_TEAM,
            HERE / "fixtures" / "ynwa-redirect",
            stage / "ynwa",
            stage / "team",
        ]
        for root in roots:
            self.assertTrue(root.is_dir(), root)
            for path in root.rglob("*"):
                if not path.is_file():
                    continue
                data = path.read_bytes()
                scan_bytes(data, str(path))
                if path.suffix.lower() in {".html", ".svg", ".md", ".txt", ".tsx", ".css", ".js"}:
                    allow = path.name == "README.md" and TEAM_FIXTURE in path.parents
                    scan_text(data.decode("utf-8"), str(path), allow_canvas_provenance=allow)
        for path in HERE.rglob("*"):
            if not path.is_file() or path.name == "test_public_mirrors.py":
                continue
            if "__pycache__" in path.parts:
                continue
            body = path.read_bytes()
            self.assertNotIn(b"bc-ecf508e0", body, str(path))
            self.assertNotIn(b"1Z999", body, str(path))
            self.assertNotIn(b"NYL-", body, str(path))


def _files(root: Path) -> dict[str, bytes]:
    found = {}
    for path in root.rglob("*"):
        if path.is_file():
            found[path.relative_to(root).as_posix()] = path.read_bytes()
    return found


def _zip(path: Path, files: dict[str, bytes]) -> None:
    with zipfile.ZipFile(path, "w") as archive:
        for name, data in files.items():
            archive.writestr(name, data)



class SlackIconTests(unittest.TestCase):
    """Owner 2026-11-11/12 and 2026-12-01: Slack, YouTube, TikTok, Car, X icons to the right of YNWA; /slack must not return."""

    def test_icon_is_injected_beside_ynwa_and_is_idempotent(self) -> None:
        from hub_links import ensure_slack_icon, rewrite_root_hub_links, SLACK_HREF, YOUTUBE_HREF, TIKTOK_HREF, X_HREF, CAR_HREF
        html = '<style>h1{margin:0 0 32px}</style><h1>YNWA</h1><div class="grid">'
        once = ensure_slack_icon(html)
        self.assertIn('class="ynwa-title"', once)
        self.assertIn(f'href="{SLACK_HREF}"', once)
        self.assertIn('aria-label="TwoComma Slack"', once)
        self.assertIn(f'href="{YOUTUBE_HREF}"', once)
        self.assertIn('aria-label="TwoSnipped on YouTube"', once)
        self.assertIn(f'href="{TIKTOK_HREF}"', once)
        self.assertIn('aria-label="TwoSnipped on TikTok"', once)
        self.assertIn(f'href="{X_HREF}"', once)
        self.assertIn('aria-label="TwoSnipped on X"', once)
        self.assertIn(f'href="{CAR_HREF}"', once)
        self.assertIn('aria-label="Car cost comparison"', once)
        self.assertIn('title="Car cost comparison"', once)
        self.assertLess(once.find(SLACK_HREF), once.find(YOUTUBE_HREF))
        self.assertLess(once.find(YOUTUBE_HREF), once.find(TIKTOK_HREF))
        self.assertLess(once.find(TIKTOK_HREF), once.find(CAR_HREF))
        self.assertLess(once.find(CAR_HREF), once.find(X_HREF))
        self.assertIn('target="_blank"', once)
        self.assertIn('rel="noopener"', once)
        self.assertIn("<svg", once)
        self.assertEqual(once, ensure_slack_icon(once))
        self.assertEqual(once.count(SLACK_HREF), 1)
        self.assertEqual(once.count(YOUTUBE_HREF), 1)
        self.assertEqual(once.count(TIKTOK_HREF), 1)
        self.assertEqual(once.count(X_HREF), 1)
        self.assertEqual(once.count(CAR_HREF), 1)
        src = '<style>h1{margin:0 0 32px}</style><h1>YNWA</h1><a href="https://team.twocommanews.com">t</a>'
        out = rewrite_root_hub_links(src)
        self.assertIn('href="/team/"', out)
        self.assertIn(f'href="{SLACK_HREF}"', out)
        self.assertIn(f'href="{YOUTUBE_HREF}"', out)
        self.assertIn(f'href="{TIKTOK_HREF}"', out)
        self.assertIn(f'href="{X_HREF}"', out)
        self.assertIn(f'href="{CAR_HREF}"', out)
        self.assertEqual(out, rewrite_root_hub_links(out))
        src2 = '<style>h1{margin:0 0 32px}</style><h1>YNWA</h1><a href="https://car.twocommanews.com/">c</a>'
        out2 = rewrite_root_hub_links(src2)
        self.assertIn('href="/car/"', out2)
        self.assertEqual(out2.count('https://car.twocommanews.com'), 0)

    def test_prepare_root_hub_keeps_icon_and_refuses_slack_dir(self) -> None:
        from root_ownership import is_owned, is_protected
        from ynwa_prepare import MirrorError, prepare_root_hub
        from hub_links import rewrite_root_hub_links, SLACK_HREF, YOUTUBE_HREF, TIKTOK_HREF, X_HREF, CAR_HREF
        self.assertTrue(is_protected("slack/index.html"))
        self.assertFalse(is_owned("slack/index.html"))
        self.assertFalse(is_owned("slack/counts.json"))
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(lambda: shutil.rmtree(tmp, ignore_errors=True))
        stage = tmp / "stage"
        prepare_root_hub(str(YNWA_FIXTURE), str(stage))
        page = (stage / "index.html").read_text(encoding="utf-8")
        source = (YNWA_FIXTURE / "index.html").read_text(encoding="utf-8")
        self.assertEqual(page, rewrite_root_hub_links(source))
        self.assertIn(f'href="{SLACK_HREF}"', page)
        self.assertIn('aria-label="TwoComma Slack"', page)
        self.assertIn(f'href="{YOUTUBE_HREF}"', page)
        self.assertIn('aria-label="TwoSnipped on YouTube"', page)
        self.assertIn(f'href="{TIKTOK_HREF}"', page)
        self.assertIn('aria-label="TwoSnipped on TikTok"', page)
        self.assertIn(f'href="{X_HREF}"', page)
        self.assertIn('aria-label="TwoSnipped on X"', page)
        self.assertIn(f'href="{CAR_HREF}"', page)
        self.assertIn('aria-label="Car cost comparison"', page)
        self.assertLess(page.find(SLACK_HREF), page.find(YOUTUBE_HREF))
        self.assertLess(page.find(YOUTUBE_HREF), page.find(TIKTOK_HREF))
        self.assertLess(page.find(TIKTOK_HREF), page.find(CAR_HREF))
        self.assertLess(page.find(CAR_HREF), page.find(X_HREF))
        rejected = tmp / "with-slack"
        shutil.copytree(YNWA_FIXTURE, rejected)
        (rejected / "slack").mkdir()
        (rejected / "slack" / "index.html").write_text("<h1>no</h1>", encoding="utf-8")
        with self.assertRaises(MirrorError) as caught:
            prepare_root_hub(str(rejected), str(tmp / "rejected-out"))
        self.assertIn("slack", str(caught.exception).lower())
        self.assertFalse((tmp / "rejected-out").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
