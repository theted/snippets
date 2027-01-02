import {
  useId, useState, type ChangeEvent, type KeyboardEvent,
} from 'react';
import { SNIPPET_LIMITS, type SnippetFacets } from '../types';
import { normalizeTag, normalizeTags } from '../utils/tags';
import TagName from './TagName';

const MAX_SUGGESTIONS = 6;

type Props = {
  id: string;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  /** What is typed and not a tag yet. The form keeps it, so that saving includes it. */
  text: string;
  onTextChange: (text: string) => void;
  /** Tags in use, most used first. */
  known: SnippetFacets['tags'];
};

/** Tags that start with the text come before those that only contain it. */
const suggest = (known: Props['known'], chosen: string[], text: string) => {
  const typed = normalizeTag(text);
  const others = known.filter(({ tag }) => tag !== typed && !chosen.includes(tag));

  return [
    ...others.filter(({ tag }) => tag.startsWith(typed)),
    // One letter is in most tags, which says nothing.
    ...others.filter(({ tag }) => typed.length > 1 && tag.includes(typed) && !tag.startsWith(typed)),
  ].slice(0, MAX_SUGGESTIONS);
};

const TagField = ({
  id, tags, onTagsChange, text, onTextChange, known,
}: Props) => {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const isFull = tags.length >= SNIPPET_LIMITS.tags;
  const suggestions = isOpen && !isFull ? suggest(known, tags, text) : [];

  const close = () => {
    setIsOpen(false);
    setActive(-1);
  };

  const add = (...values: string[]) => {
    onTagsChange(normalizeTags([...tags, ...values]).slice(0, SNIPPET_LIMITS.tags));
    onTextChange('');
    close();
  };

  // A comma ends a tag, so a pasted list becomes all of its tags at once.
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const parts = event.target.value.split(',');
    const rest = parts.pop() ?? '';

    if (parts.length > 0) add(...parts);
    onTextChange(rest.slice(0, SNIPPET_LIMITS.tag));
    setIsOpen(rest.trim() !== '');
    setActive(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const chosen = suggestions[active]?.tag ?? text;

    // Ctrl+Enter saves the form, and an empty field leaves Enter to it as well.
    if (event.key === 'Enter' && !event.ctrlKey && normalizeTag(chosen)) {
      event.preventDefault();
      add(chosen);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // One place more than there are suggestions: the typed text itself.
      const places = suggestions.length + 1;
      setActive(((active + 1 + step + places) % places) - 1);
    } else if (event.key === 'Escape' && suggestions.length > 0) {
      // Only the suggestions close, not the dialog around the form.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Backspace' && !text && tags.length > 0) {
      onTagsChange(tags.slice(0, -1));
    }
  };

  const handleBlur = () => {
    if (normalizeTag(text)) add(text);
    close();
  };

  return (
    <div className="tag-field">
      <div className="glass-input-group tag-field__box">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            className="tag"
            aria-label={`Remove tag ${tag}`}
            onClick={() => onTagsChange(tags.filter((other) => other !== tag))}
          >
            <TagName tag={tag} />
            <span aria-hidden="true">×</span>
          </button>
        ))}
        <input
          id={id}
          className="glass-input"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          readOnly={isFull}
          placeholder={isFull ? `${SNIPPET_LIMITS.tags} tags is the most` : (tags.length === 0 && 'react, hooks') || undefined}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-describedby={`${id}-hint`}
        />
      </div>

      <ul id={listId} role="listbox" aria-label="Tags in use" className="tag-field__list" hidden={suggestions.length === 0}>
        {suggestions.map(({ tag, count }, index) => (
          // The keyboard picks an option from the input, with aria-activedescendant.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <li
            key={tag}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            className="tag-field__option"
            // Keeps the focus in the field, whose blur would add the unfinished text.
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => add(tag)}
          >
            <TagName tag={tag} />
            {' '}
            <span className="tag__count">{count}</span>
          </li>
        ))}
      </ul>

      <p id={`${id}-hint`} className="tag-field__hint">Enter or a comma adds a tag.</p>
    </div>
  );
};

export default TagField;
