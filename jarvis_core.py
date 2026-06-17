import os
import random
from datetime import datetime
import requests
from datetime import datetime

today = datetime.now().strftime("%Y-%m-%d")

prompt = f"""
You are KITANA, an advanced AI assistant.

Current date: {today}

Never claim your knowledge is limited to 2023.
If information may be outdated, say that you do not have live internet access unless search results are provided.
"""

class KITANA:


    def __init__(self):
        self.name = "KITANA"
        self.version = "1.0.0"

        # Groq config
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        self.groq_api_url = "https://api.groq.com/openai/v1/chat/completions"

        self.memory = []

        self.greeting_responses = [
            "Good morning.",
            "Hello , How may I assist you?",
            "At your service.",
            "Ready when you are ."
        ]


    def process_message(self, message):
        message_lower = message.lower().strip()

        # Tools first
        tool_response = self._run_tools(message_lower)
        if tool_response:
            return tool_response

        # AI fallback
        if self.groq_api_key:
            try:
                response = self._call_groq(message)
                self._save_memory(message, response)
                return response
            except Exception as e:
                return f"AI error: {str(e)[:120]}"

        return "Groq API key not configured."


    def _call_groq(self, prompt):
        headers = {
            "Authorization": f"Bearer {self.groq_api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": self.groq_model,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are KITANA, an advanced AI assistant. "
                        "Be concise, intelligent, and professional."
                    )
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "temperature": 0.7,
            "max_tokens": 300
        }

        response = requests.post(
            self.groq_api_url,
            json=payload,
            headers=headers,
            timeout=20
        )

    
        if response.status_code != 200:
            raise Exception(response.text)

        data = response.json()

        return data["choices"][0]["message"]["content"].strip()


    def _run_tools(self, message):
        if any(word in message for word in ["hello", "hi", "hey"]):
            return random.choice(self.greeting_responses)

        if "time" in message:
            return self._get_time()

        if "date" in message or "today" in message:
            return self._get_date()

        if "joke" in message:
            return self._get_joke()

        if "name" in message or "who are you" in message:
            return f"I am {self.name}, version {self.version}."

        if "status" in message:
            return "All systems operational."

        return None

    def _save_memory(self, user, assistant):
        self.memory.append({
            "user": user,
            "assistant": assistant
        })

        # keep last 20 interactions
        self.memory = self.memory[-20:]

    def _get_time(self):
        return f"Current time is {datetime.now().strftime('%H:%M:%S')}"

    def _get_date(self):
        return f"Today is {datetime.now().strftime('%A, %B %d, %Y')}"

    def _get_joke(self):
        jokes = [
            "Why do programmers prefer dark mode? Because light attracts bugs.",
            "AI joke: I tried to be normal once… worst experience ever.",
            "Debugging: removing bugs you didn't know you invited."
        ]
        return random.choice(jokes)

    def get_available_commands(self):
        return [
            "hello/hi",
            "time - current time",
            "date - current date",
            "joke - tell a joke",
            "status - system status",
            "who are you - identity"
        ]