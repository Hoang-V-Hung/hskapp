export type FormErrors = Partial<
  Record<
    | 'confirmPassword'
    | 'email'
    | 'form'
    | 'fullName'
    | 'oldPassword'
    | 'password'
    | 'username',
    string
  >
>;

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return 'Vui lòng nhập email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
    return 'Email không đúng định dạng.';
  return undefined;
}

export const maxPasswordLength = 72;

export function validateNewPassword(
  password: string,
  confirmation: string,
  mode: 'change' | 'register' | 'reset',
): FormErrors {
  const label = mode === 'register' ? 'mật khẩu' : 'mật khẩu mới';
  const errors: FormErrors = {};
  if (!password) errors.password = `Vui lòng nhập ${label}.`;
  else if (password.length < 6) {
    errors.password =
      mode === 'change'
        ? 'Mật khẩu mới phải có ít nhất 6 ký tự.'
        : 'Mật khẩu phải có ít nhất 6 ký tự.';
  } else if (mode === 'reset' && password.length > maxPasswordLength) {
    errors.password = `Mật khẩu tối đa ${maxPasswordLength} ký tự.`;
  }
  if (!confirmation) errors.confirmPassword = `Vui lòng xác nhận ${label}.`;
  else if (confirmation !== password)
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  return errors;
}

const messages: Record<string, string> = {
  accountNotActive:
    'Tài khoản chưa được kích hoạt. Vui lòng liên hệ quản trị viên.',
  accountPendingApproval: 'Tài khoản đang chờ quản trị viên duyệt.',
  emailAlreadyExists: 'Email này đã được đăng ký.',
  incorrectEmailOrPassword: 'Email hoặc mật khẩu không đúng.',
  incorrectOldPassword: 'Mật khẩu hiện tại không đúng.',
  incorrectPassword: 'Mật khẩu không đúng.',
  invalidHash: 'Liên kết đổi mật khẩu không hợp lệ hoặc đã hết hạn.',
  missingOldPassword: 'Vui lòng nhập mật khẩu hiện tại.',
  usernameAlreadyExists: 'Tên người dùng này đã tồn tại.',
};

export async function getFormErrors(
  error: unknown,
  fallback: string,
): Promise<FormErrors> {
  const response = (error as { response?: Response } | null)?.response;
  if (!response)
    return {
      form:
        readable((error as Error | null)?.message) ??
        'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
    };
  try {
    const data = await (
      typeof response.clone === 'function' ? response.clone() : response
    ).json();
    const errors = data?.errors ?? {};
    const result: FormErrors = {};
    for (const field of [
      'email',
      'username',
      'password',
      'oldPassword',
      'fullName',
    ] as const) {
      if (errors[field]) {
        const defaults = {
          email: 'Email không hợp lệ.',
          fullName: 'Tên hiển thị không hợp lệ.',
          oldPassword: 'Mật khẩu hiện tại không đúng.',
          password: 'Mật khẩu phải có ít nhất 6 ký tự.',
          username: 'Tên người dùng không hợp lệ.',
        };
        result[field] =
          errors[field] === 'notFound' && field === 'email'
            ? 'Email hoặc mật khẩu không đúng.'
            : (readable(errors[field]) ?? defaults[field]);
      }
    }
    if (errors.status || errors.hash)
      result.form =
        readable(errors.status ?? errors.hash) ??
        readable(data?.message) ??
        fallback;
    if (!Object.keys(result).length)
      result.form = readable(data?.message) ?? fallback;
    return result;
  } catch {
    return { form: fallback };
  }
}

function readable(value: unknown): string | undefined {
  if (Array.isArray(value))
    return value.map(readable).filter(Boolean).join('\n') || undefined;
  if (typeof value !== 'string' || !value.trim()) return undefined;
  if (messages[value]) return messages[value];
  // Do not expose machine codes or English validator messages as user copy.
  return /[\u00c0-\u1eff]/.test(value) ? value : undefined;
}
