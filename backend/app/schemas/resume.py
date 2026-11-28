from pydantic import BaseModel, ConfigDict


class ResumeCreated(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int

