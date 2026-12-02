#!/usr/bin/env python3
"""İmzalı AAB'yi Google Play Developer API ile doğrudan Play Console'a yükler.

Paket sunucudan sunucuya gider; telefona indirilmez. Sürüm seçilen kanalda
TASLAK olarak oluşturulur: Play Console'da "Yayınlama özeti → İncelemeye gönder"
adımı yine elle yapılır.

Ortam değişkenleri:
  PLAY_SERVICE_ACCOUNT_JSON  hizmet hesabı anahtarı (GitHub gizli ayarı)
  AAB                        imzalı .aab dosyasının yolu
  PACKAGE                    uygulama paket adı (tr.sukun.cevrimdisi)
  TRACK                      kanal: internal | alpha | beta | production
  RELEASE_NAME               sürüm adı (ör. "1288001 (r1288)")
  NOTES_TR                   isteğe bağlı Türkçe sürüm notu
"""
import json
import os
import sys

import google_auth_httplib2
import httplib2
from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

SCOPE = "https://www.googleapis.com/auth/androidpublisher"


def main() -> int:
    raw = os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", "").strip()
    if not raw:
        print("::error::PLAY_SERVICE_ACCOUNT_JSON gizli ayarı boş.")
        return 1
    try:
        info = json.loads(raw)
    except json.JSONDecodeError:
        print("::error::PLAY_SERVICE_ACCOUNT_JSON geçerli bir JSON değil; dosyanın tamamı eklenmeli.")
        return 1

    aab = os.environ["AAB"]
    package = os.environ["PACKAGE"]
    track = os.environ.get("TRACK", "alpha")
    name = os.environ.get("RELEASE_NAME", "")
    notes = os.environ.get("NOTES_TR", "").strip()

    creds = service_account.Credentials.from_service_account_info(info, scopes=[SCOPE])
    # Play işlemeyi son parçadan sonra yapar; büyük paketlerde yanıt dakikalar sürebilir.
    raw = httplib2.Http(timeout=1800)
    # Devam ettirilebilir yüklemede 308 "Resume Incomplete" bir yönlendirme değildir.
    raw.redirect_codes = raw.redirect_codes - {308}
    http = google_auth_httplib2.AuthorizedHttp(creds, http=raw)
    api = build("androidpublisher", "v3", http=http, cache_discovery=False)
    edits = api.edits()

    try:
        edit_id = edits.insert(packageName=package, body={}).execute()["id"]
        media = MediaFileUpload(aab, mimetype="application/octet-stream",
                                resumable=True, chunksize=32 * 1024 * 1024)
        req = edits.bundles().upload(packageName=package, editId=edit_id, media_body=media)
        resp = None
        while resp is None:
            status, resp = req.next_chunk(num_retries=5)
            if status:
                print(f"Yükleniyor: %{int(status.progress() * 100)}", flush=True)
        code = resp["versionCode"]
        print(f"Paket yüklendi: sürüm kodu {code}")

        release = {"versionCodes": [str(code)], "status": "draft"}
        if name:
            release["name"] = name
        if notes:
            release["releaseNotes"] = [{"language": "tr-TR", "text": notes[:500]}]
        edits.tracks().update(packageName=package, editId=edit_id, track=track,
                              body={"track": track, "releases": [release]}).execute()
        edits.commit(packageName=package, editId=edit_id).execute()
    except HttpError as e:
        detail = e.content.decode("utf-8", "replace")[:800] if e.content else str(e)
        print(f"::error::Play API hatası ({e.status_code}): {detail}")
        if e.status_code in (401, 403):
            print("::error::Hizmet hesabı Play Console'da davet edilmemiş ya da 'Uygulamaları test "
                  "kanallarına yayınlama' izni eksik olabilir. Yeni davetin etkinleşmesi bazen birkaç saat sürer.")
        return 1

    print(f"Tamam: {code} '{track}' kanalında taslak sürüm olarak hazır.")
    with open(os.environ.get("GITHUB_STEP_SUMMARY", os.devnull), "a", encoding="utf-8") as fh:
        fh.write(f"- Play Console'a **doğrudan yüklendi**: kanal `{track}`, sürüm kodu {code}, durum **taslak**.\n"
                 f"- Play Console → Yayınlama özeti → **İncelemeye gönder** adımı kaldı.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
