Why dotenv?

We shouldn't hardcode database credentials inside JavaScript files. We'll store them in an environment file.

1. Understand Routes vs Controllers
These two have different responsibilities:
- Routes: Decide which function should handle an HTTP request.
- Controllers: Contain the actual application logic.