/** Only the grammars the form offers, plus the usual neighbours: the full set is ~1 MB. */
import bash from 'react-syntax-highlighter/dist/esm/languages/hljs/bash';
import c from 'react-syntax-highlighter/dist/esm/languages/hljs/c';
import cpp from 'react-syntax-highlighter/dist/esm/languages/hljs/cpp';
import csharp from 'react-syntax-highlighter/dist/esm/languages/hljs/csharp';
import css from 'react-syntax-highlighter/dist/esm/languages/hljs/css';
import dockerfile from 'react-syntax-highlighter/dist/esm/languages/hljs/dockerfile';
import go from 'react-syntax-highlighter/dist/esm/languages/hljs/go';
import haml from 'react-syntax-highlighter/dist/esm/languages/hljs/haml';
import haskell from 'react-syntax-highlighter/dist/esm/languages/hljs/haskell';
import java from 'react-syntax-highlighter/dist/esm/languages/hljs/java';
import javascript from 'react-syntax-highlighter/dist/esm/languages/hljs/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/hljs/json';
import kotlin from 'react-syntax-highlighter/dist/esm/languages/hljs/kotlin';
import less from 'react-syntax-highlighter/dist/esm/languages/hljs/less';
import markdown from 'react-syntax-highlighter/dist/esm/languages/hljs/markdown';
import perl from 'react-syntax-highlighter/dist/esm/languages/hljs/perl';
import php from 'react-syntax-highlighter/dist/esm/languages/hljs/php';
import plaintext from 'react-syntax-highlighter/dist/esm/languages/hljs/plaintext';
import prolog from 'react-syntax-highlighter/dist/esm/languages/hljs/prolog';
import python from 'react-syntax-highlighter/dist/esm/languages/hljs/python';
import ruby from 'react-syntax-highlighter/dist/esm/languages/hljs/ruby';
import rust from 'react-syntax-highlighter/dist/esm/languages/hljs/rust';
import scala from 'react-syntax-highlighter/dist/esm/languages/hljs/scala';
import scss from 'react-syntax-highlighter/dist/esm/languages/hljs/scss';
import sql from 'react-syntax-highlighter/dist/esm/languages/hljs/sql';
import stylus from 'react-syntax-highlighter/dist/esm/languages/hljs/stylus';
import swift from 'react-syntax-highlighter/dist/esm/languages/hljs/swift';
import typescript from 'react-syntax-highlighter/dist/esm/languages/hljs/typescript';
import xml from 'react-syntax-highlighter/dist/esm/languages/hljs/xml';
import yaml from 'react-syntax-highlighter/dist/esm/languages/hljs/yaml';

export const HIGHLIGHT_LANGUAGES = {
  bash, c, cpp, csharp, css, dockerfile, go, haml, haskell, java, javascript, json, kotlin, less,
  markdown, perl, php, plaintext, prolog, python, ruby, rust, scala, sql, stylus, swift,
  typescript, xml, yaml,
  // The app's "sass" covers SCSS too.
  sass: scss,
  scss,
  html: xml,
};
