from pathlib import Path

from minio import Minio
from minio.error import S3Error

from app.core.config import get_settings


class ObjectStorageService:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.local_root = Path(self.settings.local_object_store)
        self.local_root.mkdir(parents=True, exist_ok=True)
        self._client: Minio | None = None

    def _get_minio(self) -> Minio:
        if self._client is None:
            self._client = Minio(
                self.settings.minio_endpoint,
                access_key=self.settings.minio_access_key,
                secret_key=self.settings.minio_secret_key,
                secure=self.settings.minio_secure,
            )
        return self._client

    def put_bytes(self, object_key: str, data: bytes, content_type: str = "image/png") -> str:
        if self.settings.app_env == "production":
            try:
                client = self._get_minio()
                if not client.bucket_exists(self.settings.minio_bucket):
                    client.make_bucket(self.settings.minio_bucket)
                import io

                client.put_object(
                    self.settings.minio_bucket,
                    object_key,
                    io.BytesIO(data),
                    length=len(data),
                    content_type=content_type,
                )
                return object_key
            except (S3Error, Exception):
                pass

        target = self.local_root / object_key
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return object_key

    def get_bytes(self, object_key: str) -> bytes | None:
        local_file = self.local_root / object_key
        if local_file.exists():
            return local_file.read_bytes()
        if self.settings.app_env == "production":
            try:
                resp = self._get_minio().get_object(self.settings.minio_bucket, object_key)
                data = resp.read()
                resp.close()
                resp.release_conn()
                return data
            except Exception:
                return None
        return None
