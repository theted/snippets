/** A tag as it is written everywhere: the hash tells it from a language. */
const TagName = ({ tag }: { tag: string }) => (
  <span>
    <span className="tag__hash">#</span>
    {tag}
  </span>
);

export default TagName;
