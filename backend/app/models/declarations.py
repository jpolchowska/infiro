from app.clock import utc_now
from app.extensions import db


class Declaration(db.Model):
    __tablename__ = "declarations"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    confirmed_by = db.Column(db.String(20), nullable=False)
    method = db.Column(db.String(40), nullable=False)
    statements = db.Column(db.JSON, nullable=False)
    documents_version = db.Column(db.String(40), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
