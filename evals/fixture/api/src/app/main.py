from fastapi import FastAPI

from app import legacy_routes
from app.db import Base, engine
from app.documents import routes as documents

app = FastAPI()
app.include_router(documents.router)
app.include_router(legacy_routes.router)
Base.metadata.create_all(engine)
