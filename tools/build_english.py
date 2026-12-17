import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit


ROOT = Path(__file__).resolve().parents[1]
TRANSLATIONS = json.loads((ROOT / 'translations/en.json').read_text(encoding='utf-8'))
ROUTES = {
    'index': 'index-en',
    'Discord': 'Discord-en',
    'curriculum': 'curriculum-eng',
    'redes': 'redes-en',
    'proximamente': 'proximamente-en',
    'gracias': 'thanks',
    'prueba': 'prueba-en',
    'test': 'test-en',
    **{page.stem: page.stem + '-en' for page in (ROOT / 'Paginas_Proyectos').glob('*.html')
       if not page.stem.endswith('-en')},
}
REVERSE_ROUTES = {english: spanish for spanish, english in ROUTES.items()}
PDFS = {
    'cv/Carta de Presentación.pdf': 'cv/Cover Letter.pdf',
    'cv/Curriculum-es.pdf': 'cv/Curriculum-en.pdf',
}
DYNAMIC_TEXT = [
    'Mostrar más', 'Mostrar menos', 'Imágenes del proyecto', 'Abrir original',
    'Cerrar', 'Anterior', 'Siguiente', 'Copiado',
]


def translate(value):
    normalized = re.sub(r'\s+', ' ', value).strip()
    if not normalized or not re.search(r'[A-Za-zÀ-ÿ]', normalized):
        return value
    if normalized not in TRANSLATIONS:
        raise ValueError(f'Falta una traducción en translations/en.json: {normalized}')
    leading = re.match(r'^\s*', value).group()
    trailing = re.search(r'\s*$', value).group()
    return leading + TRANSLATIONS[normalized] + trailing


def language_link(value, reverse=False):
    url = urlsplit(value)
    if url.netloc and url.netloc != 'vikekn.github.io':
        return value
    prefix, separator, filename = url.path.rpartition('/')
    extension = '.html' if filename.endswith('.html') else ''
    name = filename[:-5] if extension else filename
    routes = REVERSE_ROUTES if reverse else ROUTES
    if name not in routes:
        return value
    path = prefix + separator + routes[name] + extension
    return urlunsplit((url.scheme, url.netloc, path, url.query, url.fragment))


class EnglishPage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.output = []
        self.stack = []
        self.raw_tags = {'script', 'style'}
        self.void_tags = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
                          'link', 'meta', 'param', 'source', 'track', 'wbr'}

    def start_tag(self, tag, attrs):
        values = dict(attrs)
        switch = 'data-language-switch' in values
        result = []
        for name, value in attrs:
            if value is None:
                result.append(name)
                continue
            if tag == 'html' and name == 'lang':
                value = 'en'
            elif name == 'href':
                value = language_link(value, reverse=switch)
            elif name in {'placeholder', 'aria-label', 'title', 'alt'}:
                value = translate(value)
            elif tag == 'meta' and values.get('name') == 'description' and name == 'content':
                value = translate(value)
            elif name == 'data-rotate':
                value = json.dumps([translate(text) for text in json.loads(value)], ensure_ascii=False)
            elif tag == 'input' and values.get('name') == '_next' and name == 'value':
                value = language_link(value)
            elif tag == 'embed' and name == 'src' and value in PDFS:
                value = PDFS[value]
            result.append(f'{name}="{html.escape(value, quote=True)}"')
        return '<' + tag + (' ' + ' '.join(result) if result else '') + '>', switch

    def handle_starttag(self, tag, attrs):
        markup, switch = self.start_tag(tag, attrs)
        self.output.append(markup)
        if tag not in self.void_tags:
            self.stack.append((tag, switch))

    def handle_startendtag(self, tag, attrs):
        markup, _ = self.start_tag(tag, attrs)
        self.output.append(markup[:-1] + ' />')

    def handle_endtag(self, tag):
        self.output.append(f'</{tag}>')
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        if self.stack and self.stack[-1][0] in self.raw_tags:
            self.output.append(data)
            return
        if any(switch for _, switch in self.stack) and data.strip():
            value = re.sub(r'\S[\s\S]*\S|\S', 'Español', data, count=1)
        else:
            value = translate(data)
        self.output.append(html.escape(value, quote=False))

    def handle_comment(self, data):
        self.output.append('<!--' + data + '-->')

    def handle_decl(self, decl):
        self.output.append('<!' + decl + '>')


def main():
    sources = [ROOT / (name + '.html') for name in
               ['index', 'Discord', 'curriculum', 'redes', 'proximamente', 'gracias']]
    sources += [page for page in (ROOT / 'Paginas_Proyectos').glob('*.html')
                if not page.stem.endswith('-en')]
    sources += [ROOT / 'bio/prueba.html', ROOT / 'test/test.html']
    pages = {}
    for source in sources:
        parser = EnglishPage()
        parser.feed(source.read_text(encoding='utf-8'))
        parser.close()
        destination = source.with_name(ROUTES[source.stem] + '.html')
        pages[destination] = ''.join(parser.output)
    for destination, content in pages.items():
        destination.write_text(content, encoding='utf-8')
    labels = {text: TRANSLATIONS[text] for text in DYNAMIC_TEXT}
    (ROOT / 'js/translations-en.js').write_text(
        'window.portfolioEnglish = ' + json.dumps(labels, ensure_ascii=False, indent=4) + ';\n',
        encoding='utf-8',
    )
    print(f'Generadas {len(pages)} páginas en inglés')


if __name__ == '__main__':
    main()
