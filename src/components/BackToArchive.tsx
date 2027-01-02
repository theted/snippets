import { Link } from 'react-router-dom';
import { GlassButton } from 'glass-design-system';
import Icon from './Icon';

/** The way home from a page that is not the archive. */
const BackToArchive = ({ size = 'md' }: { size?: 'md' | 'lg' }) => (
  <GlassButton as={Link} to="/" size={size}>
    <Icon name="home" style={{ fontSize: '0.85em' }} />
    Back to archive
  </GlassButton>
);

export default BackToArchive;
