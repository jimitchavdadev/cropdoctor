import os

os.environ["APP_ENV"] = "test"
os.environ["SECRET_KEY"] = "cropdoctor-test-secret-key-min-32-chars"

from collections.abc import AsyncGenerator

import cv2
import numpy as np
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.database import Base, get_db
from app.db.treatment_data import TREATMENT_SEED
from app.main import app
from app.models.domain import TreatmentGuide

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"


def make_test_png(
    bg_bgr: tuple[int, int, int], spot_bgr: tuple[int, int, int] | None = None
) -> bytes:
    img = np.full((128, 128, 3), bg_bgr, dtype=np.uint8)
    if spot_bgr is not None:
        cv2.circle(img, (40, 40), 14, spot_bgr, -1)
        cv2.circle(img, (85, 85), 14, spot_bgr, -1)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


@pytest_asyncio.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    engine = create_async_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as session:
        for row in TREATMENT_SEED:
            session.add(
                TreatmentGuide(
                    disease_label=row[0],
                    pathogen_type=row[1],
                    symptoms_summary=row[2],
                    recommended_action=row[3],
                    active_ingredient=row[4],
                    organic_option=row[5],
                    pre_harvest_interval_days=row[6],
                )
            )
        await session.commit()
        yield session
    await engine.dispose()


@pytest_asyncio.fixture
async def client(
    db_session: AsyncSession, tmp_path, monkeypatch
) -> AsyncGenerator[AsyncClient, None]:
    from app.api.v1.endpoints import diagnostics

    monkeypatch.setattr(diagnostics.storage, "local_root", tmp_path / "minio")
    monkeypatch.setenv("MLFLOW_TRACKING_URI", f"file:{tmp_path / 'mlruns'}")

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()
