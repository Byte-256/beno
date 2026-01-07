
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup

from langchain_openai import ChatOpenAI
from langchain_community.chains import RetrievalQA
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings


# ---------------------------
# LM Studio (OpenAI compatible)
# ---------------------------
llm = ChatOpenAI(
    model="local-model",
    temperature=0.2
)

# ---------------------------
# Local embeddings (offline)
# ---------------------------
embeddings = HuggingFaceEmbeddings(
    model_name="all-MiniLM-L6-v2"
)

# ---------------------------
# Vector DB
# ---------------------------
vectordb = Chroma(
    persist_directory="./db",
    embedding_function=embeddings
)

# ---------------------------
# Playwright Web Search
# ---------------------------
def browser_search(query, max_results=3):
    texts = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        page.goto(f"https://www.bing.com/search?q={query}")
        page.wait_for_timeout(3000)

        soup = BeautifulSoup(page.content(), "html.parser")
        for item in soup.select("li.b_algo")[:max_results]:
            texts.append(item.get_text(" ", strip=True))

        browser.close()

    return "\n".join(texts)


def add_search_to_db(query):
    text = browser_search(query)
    if text.strip():
        vectordb.add_texts(
            [text],
            metadatas=[{"source": "web"}]
        )


# ---------------------------
# RAG Chain
# ---------------------------
qa = RetrievalQA.from_chain_type(
    llm=llm,
    retriever=vectordb.as_retriever()
)


# ---------------------------
# Run
# ---------------------------
query = "Latest news on AI regulation in 2026"
add_search_to_db(query)

print(qa.run(query))
