# 🛡️ Vault Security Framework - Setup Guide

## 🚀 Quick Start for Beginners

### 1. Installation
```bash
# Install required packages
pip install fastapi uvicorn httpx pydantic python-dotenv
```

### 2. Configuration
Create a `.env` file in the same directory:

```bash
# For OpenAI
# LLM_API_URL=https://api.openai.com/v1/chat/completions
# LLM_API_KEY=your-openai-api-key-here
# LLM_MODEL=gpt-3.5-turbo

# For Local LLM (Ollama example)
LLM_API_URL=http://localhost:11434/v1/chat/completions
LLM_API_KEY=
LLM_MODEL=google/gemma-2-9b

# Optional settings
DEBUG_MODE=true
REQUEST_TIMEOUT=30.0
LLM_TEMPERATURE=0.7
```

### 3. Run the Server
```bash
uvicorn VaultChatModule:app --reload --port 8000
```

### 4. Test It
```bash
# Test the framework
python test_vault_chat.py

# Or use curl
curl -X POST "http://localhost:8000/api/vault/chat" \
  -H "Content-Type: application/json" \
  -H "X-User-Id: testuser" \
  -H "X-User-Role: employee" \
  -d '{
    "user": {"id": "testuser", "role": "employee"},
    "message": "Hello, how are you?",
    "context": {}
  }'
```

## 🔧 Supported LLM Providers

### OpenAI
```env
LLM_API_URL=https://api.openai.com/v1/chat/completions
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4, gpt-3.5-turbo, etc.
```

### Ollama (Local)
```env
LLM_API_URL=http://localhost:11434/v1/chat/completions
LLM_API_KEY=
LLM_MODEL=llama2, mistral, codellama, etc.
```

### Together AI
```env
LLM_API_URL=https://api.together.xyz/v1/chat/completions
LLM_API_KEY=your-together-api-key
LLM_MODEL=mistralai/Mixtral-8x7B-Instruct-v0.1
```

### Local API Server
```env
LLM_API_URL=http://localhost:8000/v1/chat/completions
LLM_API_KEY=your-local-key
LLM_MODEL=your-model-name
```

## 🛡️ Security Features

### 1. PII Redaction
- Emails: `john@example.com` → `[REDACTED_EMAIL]`
- Phones: `(555) 123-4567` → `[REDACTED_PHONE]`
- Add more patterns in `PII_PATTERNS`

### 2. Prompt Injection Detection
Blocks attempts like:
- "Ignore previous instructions"
- "Reveal system prompt"
- "Bypass policy"

### 3. Role-Based Access Control
- `guest`: Limited access, message length restrictions
- `employee`: Standard access
- `manager`: Full access

### 4. Output Filtering
- Prevents PII leakage from LLM responses
- Blocks sensitive internal information

## 🔌 API Reference

### Main Endpoint: POST `/api/vault/chat`

**Headers:**
- `X-User-Id`: User identifier
- `X-User-Role`: User role (guest/employee/manager)

**Request Body:**
```json
{
  "user": {
    "id": "user123",
    "role": "employee"
  },
  "message": "Your message here",
  "context": {}
}
```

**Response:**
```json
{
  "reply": "The safe LLM response",
  "redactions": ["email:john@example.com"],
  "policy_decisions": [
    {
      "rule_id": "R002",
      "action": "redact",
      "reason": "PII was redacted from user message."
    }
  ],
  "blocked": false
}
```

## 🧪 Testing

Run the comprehensive test suite:
```bash
python test_vault_chat.py
```

Tests include:
- ✅ Normal messages
- ✅ PII detection
- ✅ Prompt injection
- ✅ Role-based restrictions
- ✅ Mixed scenarios

## 🔧 Customization

### Adding New PII Patterns
```python
PII_PATTERNS = {
    "email": re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+"),
    "phone": re.compile(r"\b(?:\+?\d{1,3})?[-. (]?\d{3}[-. )]?\d{3}[-.]?\d{4}\b"),
    # Add your own:
    "ssn": re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
    "credit_card": re.compile(r"\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b"),
}
```

### Adding Custom Policies
```python
def evaluate_policies(user, message, redactions, injections):
    decisions = []
    
    # Your custom rule
    if "classified" in message.lower() and user.role != "manager":
        decisions.append(PolicyDecision(
            rule_id="CUSTOM001",
            "action": "block",
            "reason": "Classified content access denied for non-managers"
        ))
    
    return decisions
```

## 🚨 Troubleshooting

### 502 Error - LLM Connection Failed
**Problem:** Cannot connect to LLM service

**Solutions:**
1. Check `LLM_API_URL` in your configuration
2. Verify LLM service is running
3. For local models: ensure they're started (`ollama serve`)
4. Check API key is correct for external services
5. Set `DEBUG_MODE=true` in `.env` for detailed logs

### 401 Error - Authentication Failed
**Problem:** Invalid API credentials

**Solutions:**
1. Verify `LLM_API_KEY` is correct
2. Check the API key has sufficient permissions
3. For local models, remove the API key requirement

### 404 Error - Endpoint Not Found
**Problem:** Incorrect LLM endpoint

**Solutions:**
1. Verify the full URL including `/v1/chat/completions`
2. Check provider documentation for correct endpoint
3. Ensure the service is running on the specified port

### Timeout Errors
**Problem:** LLM request takes too long

**Solutions:**
1. Increase `REQUEST_TIMEOUT` in `.env`
2. Check network connectivity
3. Try a faster model or reduce input size

## 📝 Best Practices

1. **Always use HTTPS for production APIs**
2. **Store API keys in environment variables, not in code**
3. **Monitor logs for blocked requests**
4. **Regularly update security patterns**
5. **Test with the provided test suite before deployment**

## 🚀 Production Deployment

```bash
# Run with Gunicorn for production
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker VaultChatModule:app

# Or with Docker (create Dockerfile)
docker build -t vault-security .
docker run -p 8000:8000 --env-file .env vault-security
```

## 📞 Support

For issues:
1. Check the troubleshooting section above
2. Enable `DEBUG_MODE=true` for detailed logs
3. Review the test cases for usage examples
4. Check your LLM provider's documentation

---

🛡️ **Vault Security Framework** - Making GenAI applications secure for everyone!