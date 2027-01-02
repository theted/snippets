import { GlassButton, GlassDialog } from 'glass-design-system';
import Icon from './Icon';

type Props = {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const DeleteConfirmDialog = ({ open, onConfirm, onCancel }: Props) => (
  <GlassDialog
    open={open}
    onClose={onCancel}
    size="sm"
    title="Delete this snippet?"
    description="This cannot be undone. The snippet is removed from the archive for good."
    footer={(
      <>
        <GlassButton variant="ghost" onClick={onCancel} data-autofocus>Cancel</GlassButton>
        <GlassButton variant="danger" onClick={onConfirm}>
          <Icon name="trash" />
          Delete
        </GlassButton>
      </>
    )}
  />
);

export default DeleteConfirmDialog;
