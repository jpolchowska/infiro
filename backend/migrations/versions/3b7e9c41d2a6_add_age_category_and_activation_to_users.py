"""add age category and activation to users

Revision ID: 3b7e9c41d2a6
Revises: 929960f6613a
Create Date: 2026-12-13 22:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = '3b7e9c41d2a6'
down_revision = '929960f6613a'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('age_category', sa.String(length=20), nullable=True))
        batch_op.add_column(sa.Column('activated_at', sa.DateTime(), nullable=True))


def downgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('activated_at')
        batch_op.drop_column('age_category')
