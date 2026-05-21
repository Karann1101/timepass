"""add rbac_permissions table

Revision ID: a7f2b1c3d4e5
Revises: 04eca05c61ad
Create Date: 2026-05-19 12:45:00.000000+00:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "a7f2b1c3d4e5"
down_revision: Union[str, None] = "04eca05c61ad"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "rbac_permissions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("feature_key", sa.String(length=128), nullable=False),
        sa.Column("lms_admin", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("trainer", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("trainee", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("updated_by", sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("feature_key"),
        sa.ForeignKeyConstraint(
            ["updated_by"],
            ["users.id"],
            ondelete="SET NULL",
        ),
    )


def downgrade() -> None:
    op.drop_table("rbac_permissions")
