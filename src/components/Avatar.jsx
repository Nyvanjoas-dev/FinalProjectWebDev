import { classNames, getInitials } from '../utils/format';

export default function Avatar({ firstName = '', lastName = '', size = 'md', className }) {
  return (
    <span className={classNames('avatar', `avatar-${size}`, className)} aria-hidden="true">
      {getInitials(firstName, lastName)}
    </span>
  );
}
