import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import mirror


class MirrorPromotionTests(unittest.TestCase):
    def test_resumed_run_completes_the_other_mirror_with_the_same_manifest(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / "release-manifest.json"
            manifest.write_bytes(b"verified test manifest")
            (root / "previous-release.json").write_text('{"missing": true}')
            verified = {"payload": {"version": "1.2.5"}, "payloadSha256": "test-digest"}
            latest = "lees-phantom/stable/latest.json"
            mirrors = {"cos": None, "r2": None}

            def write_readiness(run_id):
                for source in mirrors:
                    (root / f"readiness-{source}.json").write_text(json.dumps({
                        "source": source, "verified": True, "version": "1.2.5",
                        "payloadSha256": "test-digest", "runId": run_id,
                    }))

            def upload(source, key, file, base, mutable):
                self.assertEqual(key, latest)
                self.assertTrue(mutable)
                if source == "r2" and mirror.env("GITHUB_RUN_ID") == "100":
                    raise OSError("temporary R2 failure")
                mirrors[source] = mirror.fingerprint(file)

            config = {"cosBaseUrl": "https://cos.example.test", "r2BaseUrl": "https://r2.example.test"}
            with patch.object(mirror, "metadata", side_effect=lambda source, key, base: mirrors[source]), \
                    patch.object(mirror, "upload", side_effect=upload):
                write_readiness("100")
                with patch.dict(mirror.os.environ, {"GITHUB_RUN_ID": "100"}), self.assertRaises(OSError):
                    mirror.promote(root, verified, {}, config, root)
                self.assertEqual(mirrors["cos"], mirror.fingerprint(manifest))
                self.assertIsNone(mirrors["r2"])

                write_readiness("101")
                with patch.dict(mirror.os.environ, {"GITHUB_RUN_ID": "101"}):
                    mirror.promote(root, verified, {}, config, root)
                self.assertEqual(mirrors["cos"], mirrors["r2"])
