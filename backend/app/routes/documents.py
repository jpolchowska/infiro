from io import BytesIO

from flask import Blueprint, jsonify, request, send_file

from app.services.document_pdf import pdf_file_name, render_pdf
from app.services.documents import find_document

bp = Blueprint("documents", __name__, url_prefix="/api/documents")


@bp.route("/<kind>", methods=["GET"])
def get_document(kind):
    document = find_document(kind, request.args.get("version"))
    if document is None:
        return jsonify({"error": "Document not found"}), 404

    return jsonify({
        "kind": document.kind,
        "title": document.title,
        "version": document.version,
        "effective_from": document.effective_from.isoformat(),
        "draft": document.draft,
        "sections": document.sections,
    }), 200


@bp.route("/<kind>/pdf", methods=["GET"])
def download_document(kind):
    document = find_document(kind, request.args.get("version"))
    if document is None:
        return jsonify({"error": "Document not found"}), 404

    return send_file(
        BytesIO(render_pdf(document)),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=pdf_file_name(document),
    )
