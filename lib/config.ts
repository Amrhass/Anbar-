// رقم فريق عنبر: بيستقبل الاستشارات لو مفيش دكتور في المحافظة، وطلبات انضمام الأطباء
export const VET_WHATSAPP = (process.env.NEXT_PUBLIC_VET_WHATSAPP || "201115976503").replace(/\D/g, "");
export const ADMIN_WHATSAPP = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || VET_WHATSAPP).replace(/\D/g, "");

export function waLink(text: string, phone = VET_WHATSAPP) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
