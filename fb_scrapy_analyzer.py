import scrapy
from scrapy.selector import Selector
import json

# Текст HTML, полученный из snapshot (имитация для теста селекторов)
# В реальном сценарии мы будем передавать сюда динамический HTML из браузера
html_content = """
<div role="main">
    <div aria-label="Timeline" role="region">
        <div class="user-post" data-topic="technology">
            <h2 aria-label="Author Name">Robert Klowski</h2>
            <div role="button" aria-label="Like">Like</div>
            <div role="button" aria-label="Leave a comment">Comment</div>
        </div>
    </div>
</div>
"""

class FBAnalyzer:
    def analyze_page(self, html):
        sel = Selector(text=html)
        
        # Пример Scrapy-селекторов для Facebook
        data = {
            "post_authors": sel.xpath('//h2[@aria-label="Author Name"]/text()').getall(),
            "like_buttons": sel.css('div[role="button"][aria-label="Like"]').getall(),
            "comment_buttons": sel.xpath('//div[@role="button" and @aria-label="Leave a comment"]').getall()
        }
        return data

analyzer = FBAnalyzer()
results = analyzer.analyze_page(html_content)
print(json.dumps(results, indent=2))
