interface AvatarProps {
  avatar: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Avatar({ avatar, size = 'md' }: AvatarProps) {
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {avatar}
    </span>
  );
}
