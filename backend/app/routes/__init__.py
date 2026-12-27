from app.routes import admin, documents, health, student


def register_blueprints(app):
    for blueprint in (health.bp, documents.bp, *admin.blueprints, *student.blueprints):
        app.register_blueprint(blueprint)
