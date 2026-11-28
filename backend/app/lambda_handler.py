"""AWS Lambda entry point: wraps the FastAPI app for API Gateway (HTTP API, payload format 2.0).

Lambda handler string: app.lambda_handler.handler
"""

from mangum import Mangum

from app.core.database import init_db
from app.main import app

# Module code runs once per Lambda cold start, so create the SQLite tables here. Mangum's
# lifespan support would run FastAPI's startup hook on *every* invocation, hence "off".
init_db()

handler = Mangum(app, lifespan="off")
