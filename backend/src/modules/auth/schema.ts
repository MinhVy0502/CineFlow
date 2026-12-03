import { z } from "zod";

export const registerBodySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập họ và tên.")
    .max(120, "Họ và tên không được vượt quá 120 ký tự."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Địa chỉ email không hợp lệ.")
    .max(255, "Email không được vượt quá 255 ký tự."),
  password: z
    .string()
    .min(8, "Mật khẩu phải có tối thiểu 8 ký tự.")
    .max(128, "Mật khẩu không được vượt quá 128 ký tự."),
});

export const loginBodySchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Địa chỉ email không hợp lệ.")
    .max(255, "Email không được vượt quá 255 ký tự."),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu.")
    .max(128, "Mật khẩu không được vượt quá 128 ký tự."),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
