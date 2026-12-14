"""create declarations table

Revision ID: 8d2f6a1c0b93
Revises: 3b7e9c41d2a6
Create Date: 2026-12-14 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = '8d2f6a1c0b93'
down_revision = '3b7e9c41d2a6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'declarations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('confirmed_by', sa.String(length=20), nullable=False),
        sa.Column('method', sa.String(length=40), nullable=False),
        sa.Column('statements', sa.JSON(), nullable=False),
        sa.Column('documents_version', sa.String(length=40), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['student_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_declarations_student_id'), ['student_id'], unique=False)


def downgrade():
    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_declarations_student_id'))
    op.drop_table('declarations')
