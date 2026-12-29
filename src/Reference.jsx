import React from 'react';
import { Code } from './Guide.jsx';

function render(node, key) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return <React.Fragment key={key}>{node.map(render)}</React.Fragment>;
  const { tag: Tag, body, id, href } = node;
  if (Tag === 'sample') return <Code key={key} label={node.label} text={body} />;
  if (Tag === 'table') {
    const [header, ...rows] = body;
    return (
      <table key={key}>
        <thead>
          <tr>
            {header.map((cell, i) => (
              <th key={i} scope="col">
                {cell.map(render)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell.map(render)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (Tag === 'a')
    return (
      <a
        key={key}
        href={href}
        {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {body.map(render)}
      </a>
    );
  return (
    <Tag key={key} data-section={id} tabIndex={id ? -1 : undefined}>
      {Array.isArray(body) ? body.map(render) : body}
    </Tag>
  );
}

const targets = {
  assistant: ['Grafana Code & Assistant', 'assets/route', 'Try the route editor'],
  art: ['Asset pipeline', 'assets', 'Inspect the ship'],
  deploy: ['Deployment reference', 'build', 'Use the guided commands'],
};

export function Reference({ chapter, name }) {
  const [label, next, action] = targets[name];
  const sections = chapter.body.filter((node) => node.tag === 'h3');
  return (
    <div className="gl-columns gl-reading">
      <article>
        <small>{label}</small>
        <h2>{chapter.title}</h2>
        {render(chapter.body[0], 0)}
        <details className="gl-toc">
          <summary>On this page</summary>
          {sections.map((node) => (
            <a key={node.id} className="gl-jump" href={'#' + name + '/' + node.id}>
              {node.body}
            </a>
          ))}
          <a className="gl-jump" href={'#' + next}>
            {action} →
          </a>
          {name === 'assistant' && (
            <a className="gl-jump" href="#code/mount">
              See the Page adapter →
            </a>
          )}
        </details>
        {chapter.body.slice(1).map(render)}
        <a className="gl-jump" href={'#' + next}>
          {action} →
        </a>
      </article>
      <aside>
        <small>On this page</small>
        <ol className="gl-path">
          {sections.map((node) => (
            <li key={node.id}>
              <a href={'#' + name + '/' + node.id}>{node.body}</a>
            </li>
          ))}
        </ol>
        <hr />
        <a className="gl-jump" href={'#' + next}>
          {action} →
        </a>
        {name === 'assistant' && (
          <a className="gl-jump" href="#code/mount">
            See the Page adapter →
          </a>
        )}
      </aside>
    </div>
  );
}
