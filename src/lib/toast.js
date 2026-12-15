import { toast as sonnerToast } from 'sonner';

function mapOptions(options) {
  if (!options || typeof options !== 'object') return undefined;
  const { icon, duration, id, position, description } = options;
  const mapped = {};
  if (duration !== undefined) mapped.duration = duration;
  if (id !== undefined) mapped.id = id;
  if (position !== undefined) mapped.position = position;
  if (description !== undefined) mapped.description = description;
  if (icon !== undefined && typeof icon !== 'string') {
    mapped.icon = icon;
  }
  return Object.keys(mapped).length > 0 ? mapped : undefined;
}

export function toast(message, options) {
  return sonnerToast(message, mapOptions(options));
}

toast.success = (message, options) => sonnerToast.success(message, mapOptions(options));
toast.error = (message, options) => sonnerToast.error(message, mapOptions(options));
toast.loading = (message, options) => sonnerToast.loading(message, mapOptions(options));
toast.dismiss = (id) => sonnerToast.dismiss(id);
toast.promise = (promise, messages, options) =>
  sonnerToast.promise(promise, {
    loading: messages?.loading,
    success: messages?.success,
    error: messages?.error,
    ...mapOptions(options),
  });
toast.custom = (renderer, options) => sonnerToast.custom(renderer, mapOptions(options));

export default toast;
