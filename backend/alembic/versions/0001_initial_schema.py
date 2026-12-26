"""Initial CropDoctor schema."""

import sqlalchemy as sa

from alembic import op

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("full_name", sa.String(120), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("role", sa.String(32), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "treatments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("disease_label", sa.String(80), nullable=False, unique=True),
        sa.Column("pathogen_type", sa.String(40), nullable=False),
        sa.Column("symptoms_summary", sa.Text(), nullable=False),
        sa.Column("recommended_action", sa.Text(), nullable=False),
        sa.Column("active_ingredient", sa.String(120), nullable=False),
        sa.Column("organic_option", sa.String(160), nullable=False),
        sa.Column("pre_harvest_interval_days", sa.Integer(), nullable=False),
    )
    op.create_table(
        "crop_observations",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("grower_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("crop_name", sa.String(80), nullable=False),
        sa.Column("field_label", sa.String(100), nullable=False),
        sa.Column("symptom_notes", sa.Text(), nullable=False),
        sa.Column("image_object_key", sa.String(255), nullable=False),
        sa.Column("overlay_object_key", sa.String(255), nullable=False),
        sa.Column("predicted_label", sa.String(80), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("severity_pct", sa.Float(), nullable=False),
        sa.Column("quality_score", sa.Float(), nullable=False),
        sa.Column("class_probabilities", sa.JSON(), nullable=False),
        sa.Column("mlflow_run_id", sa.String(64), nullable=False),
        sa.Column("review_status", sa.String(32), nullable=False),
        sa.Column("expert_label", sa.String(80), nullable=True),
        sa.Column("expert_notes", sa.Text(), nullable=False),
        sa.Column("reviewed_by_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_crop_observations_grower_id", "crop_observations", ["grower_id"])
    op.create_index(
        "ix_crop_observations_predicted_label", "crop_observations", ["predicted_label"]
    )


def downgrade() -> None:
    op.drop_index("ix_crop_observations_predicted_label", table_name="crop_observations")
    op.drop_index("ix_crop_observations_grower_id", table_name="crop_observations")
    op.drop_table("crop_observations")
    op.drop_table("treatments")
    op.drop_table("users")
