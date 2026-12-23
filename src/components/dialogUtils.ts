/** onClick ของ `DialogFrame`: คลิกโดนตัว <dialog> ตรงๆ (= พื้นหลัง) แล้วปิด
    แยกไฟล์จาก Sheet.tsx เพื่อไม่ให้ Fast Refresh สะดุด (ไฟล์ component ควร export แต่ component) */
export const closeOnBackdrop = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
};
