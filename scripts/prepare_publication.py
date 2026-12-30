#!/usr/bin/env python3
import argparse
import json
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

META_RE = re.compile(
    r'<meta\s+name=["\']publication_date["\']\s+content=["\'](\d{4}-\d{2}-\d{2})["\']\s*/?>',
    re.I,
)
BLOG_ENTRY_RE = re.compile(
    r'[ \t]*<div\s+class="timeline-entry"\s+data-publication-date="(\d{4}-\d{2}-\d{2})">'
    r'.*?</div>\s*</div>\s*</div>\n?',
    re.S,
)


def parse_args():
    p = argparse.ArgumentParser(description='Remove unpublished scheduled content from a site artifact.')
    p.add_argument('--artifact-dir', default='.', help='Directory containing the site files to filter')
    p.add_argument('--today', default=None, help='Override today as YYYY-MM-DD')
    p.add_argument('--timezone', default='America/Vancouver', help='Timezone used when --today is not provided')
    return p.parse_args()


def today_str(tz_name, override):
    if override:
        datetime.strptime(override, '%Y-%m-%d')
        return override
    return datetime.now(ZoneInfo(tz_name)).date().isoformat()


def is_future(pub_date, today):
    return pub_date > today


def read_text(path):
    return path.read_text(encoding='utf-8')


def write_text(path, text):
    path.write_text(text, encoding='utf-8')


def collect_unpublished_html(artifact_dir, today):
    unpublished = []
    for path in artifact_dir.rglob('*.html'):
        if 'website-copy' in path.parts:
            continue
        m = META_RE.search(read_text(path))
        if m and is_future(m.group(1), today):
            unpublished.append((path, m.group(1)))
    return unpublished


def remove_html_files(unpublished):
    removed = []
    for path, pub in unpublished:
        path.unlink(missing_ok=True)
        removed.append(path.name)
    return removed


def filter_blog_html(artifact_dir, today):
    path = artifact_dir / 'blog.html'
    if not path.exists():
        return False
    text = read_text(path)
    changed = False

    def repl(m):
        nonlocal changed
        if is_future(m.group(1), today):
            changed = True
            return ''
        return m.group(0)

    new_text = BLOG_ENTRY_RE.sub(repl, text)
    if changed:
        new_text = re.sub(r'(<div class="timeline" id="blog-timeline">\n)\s*\n', r'\1', new_text)
        write_text(path, new_text)
    return changed


def filter_sitemap(artifact_dir, removed_names):
    path = artifact_dir / 'sitemap.xml'
    if not path.exists() or not removed_names:
        return False
    text = read_text(path)
    changed = False
    for name in removed_names:
        pattern = re.compile(r'\s*<url>\s*<loc>[^<]*' + re.escape(name) + r'</loc>.*?</url>', re.S)
        text, n = pattern.subn('', text)
        if n:
            changed = True
    if changed:
        write_text(path, text)
    return changed


def strip_json_objects(text, removed_names):
    lines = text.splitlines()
    out = []
    i = 0
    changed = False
    while i < len(lines):
        line = lines[i]
        indent = len(line) - len(line.lstrip())
        if indent >= 4 and re.match(r'^\s*\{\s*$', line):
            block = [line]
            block_depth = 1
            j = i + 1
            while j < len(lines) and block_depth > 0:
                nxt = lines[j]
                block.append(nxt)
                block_depth += nxt.count('{') - nxt.count('}')
                j += 1
            joined = '\n'.join(block)
            if any(('"url": "' + name + '"') in joined for name in removed_names):
                changed = True
                i = j
                continue
        out.append(line)
        i += 1
    if changed:
        new_text = '\n'.join(out) + ('\n' if text.endswith('\n') else '')
        new_text = re.sub(r',(\s*[\]}])', r'\1', new_text)
        json.loads(new_text)
        return new_text
    return text


def filter_search_index(artifact_dir, removed_names):
    path = artifact_dir / 'search-index.json'
    if not path.exists() or not removed_names:
        return False
    text = read_text(path)
    new_text = strip_json_objects(text, removed_names)
    if new_text != text:
        write_text(path, new_text)
        return True
    return False


def main():
    args = parse_args()
    artifact_dir = Path(args.artifact_dir).resolve()
    today = today_str(args.timezone, args.today)

    removed_names = remove_html_files(collect_unpublished_html(artifact_dir, today))
    blog_changed = filter_blog_html(artifact_dir, today)
    sitemap_changed = filter_sitemap(artifact_dir, removed_names)
    search_changed = filter_search_index(artifact_dir, removed_names)

    print('Publication date (site timezone):', today)
    if removed_names:
        print('Removed unpublished HTML files:', ', '.join(removed_names))
    else:
        print('No unpublished HTML files removed.')
    print('blog.html updated:', blog_changed)
    print('sitemap.xml updated:', sitemap_changed)
    print('search-index.json updated:', search_changed)


if __name__ == '__main__':
    main()
