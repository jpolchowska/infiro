"""store document versions in declarations

Revision ID: c4e17a9b5d20
Revises: 8d2f6a1c0b93
Create Date: 2026-12-27 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'c4e17a9b5d20'
down_revision = '8d2f6a1c0b93'
branch_labels = None
depends_on = None

declarations = sa.table(
    'declarations',
    sa.column('id', sa.Integer()),
    sa.column('documents_version', sa.String(length=40)),
    sa.column('documents', sa.JSON()),
)


def upgrade():
    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.add_column(sa.Column('documents', sa.JSON(), nullable=True))

    connection = op.get_bind()
    for row in connection.execute(sa.select(declarations.c.id, declarations.c.documents_version)).all():
        connection.execute(
            declarations.update()
            .where(declarations.c.id == row.id)
            .values(documents={'terms': row.documents_version, 'privacy': row.documents_version})
        )

    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.alter_column('documents', existing_type=sa.JSON(), nullable=False)
        batch_op.drop_column('documents_version')


def downgrade():
    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.add_column(sa.Column('documents_version', sa.String(length=40), nullable=True))

    connection = op.get_bind()
    for row in connection.execute(sa.select(declarations.c.id, declarations.c.documents)).all():
        connection.execute(
            declarations.update()
            .where(declarations.c.id == row.id)
            .values(documents_version=row.documents['terms'])
        )

    with op.batch_alter_table('declarations', schema=None) as batch_op:
        batch_op.alter_column('documents_version', existing_type=sa.String(length=40), nullable=False)
        batch_op.drop_column('documents')
