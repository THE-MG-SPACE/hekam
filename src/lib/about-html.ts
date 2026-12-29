import sanitizeHtml from 'sanitize-html';

const allowedColor = [/^#[\da-f]{3,8}$/i, /^(?:rgb|rgba|hsl|hsla)\([\d.,%\s]+\)$/i, /^[a-z]{3,20}$/i];
const allowedLength = [/^\d{1,3}(?:\.\d{1,2})?(?:px|em|rem|%)$/i, /^auto$/i, /^0$/];

export function sanitizeAboutHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span', 'figure', 'figcaption',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    allowedAttributes: {
      '*': ['class', 'style'],
      a: ['href', 'name', 'target'],
      img: ['src', 'alt', 'width', 'height'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
    },
    allowedStyles: {
      '*': {
        color: allowedColor,
        'background-color': allowedColor,
        'font-size': allowedLength,
        'font-weight': [/^(?:normal|bold|[1-9]00)$/i],
        'text-align': [/^(?:left|right|center|justify)$/i],
        'text-decoration': [/^(?:none|underline|line-through)$/i],
        'line-height': [/^\d{1,2}(?:\.\d{1,2})?(?:px|em|rem|%)?$/i],
        margin: allowedLength,
        'margin-left': allowedLength,
        'margin-right': allowedLength,
        'margin-top': allowedLength,
        'margin-bottom': allowedLength,
        padding: allowedLength,
        'padding-left': allowedLength,
        'padding-right': allowedLength,
        'padding-top': allowedLength,
        'padding-bottom': allowedLength,
        width: allowedLength,
        'max-width': allowedLength,
      },
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    enforceHtmlBoundary: false,
    transformTags: {
      a: (tagName, attributes) => ({
        tagName,
        attribs: {
          ...attributes,
          ...(attributes.target === '_blank' ? { rel: 'noopener noreferrer' } : {}),
        },
      }),
    },
  });
}
