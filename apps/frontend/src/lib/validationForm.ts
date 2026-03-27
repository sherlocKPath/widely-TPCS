const UPPERCASE_NUM_SPECIAL_REGEX = /^[A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]+$/;
const ONLY_DIGITS_REGEX = /^\d+$/;
const HAS_DIGIT_REGEX = /\d/;

const USERNAME_REGEX = /^[a-zA-Z0-9._]+$/;
/** รหัสผ่านสากล: ขั้นต่ำ 8 ตัว, ตัวใหญ่ ตัวเล็ก ตัวเลข และอักขระพิเศษ (@$!%*?&) อย่างละ 1 */
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** รหัสเครื่องจักรต้องเป็นภาษาอังกฤษตัวใหญ่ ตัวเลข หรืออักษรพิเศษเท่านั้น และไม่ใช่ตัวเลขล้วน */
export function validateMachineCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) return "กรุณากรอกรหัสเครื่องจักร";
  
  if (!UPPERCASE_NUM_SPECIAL_REGEX.test(trimmed)) {
    return "รหัสเครื่องจักรต้องประกอบด้วยตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษเท่านั้น";
  }
  
  if (ONLY_DIGITS_REGEX.test(trimmed)) {
    return "รหัสเครื่องจักรห้ามเป็นตัวเลขล้วน (ตัวอย่าง: MC-1-A, MC-VF-01)";
  }
  
  return null;
}

/** รหัส Pack Size ต้องเป็นภาษาอังกฤษตัวใหญ่ ตัวเลข หรืออักษรพิเศษเท่านั้น และไม่ใช่ตัวเลขล้วน */
export function validatePackSizeCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) return "กรุณากรอกรหัส Pack Size";
  
  if (!UPPERCASE_NUM_SPECIAL_REGEX.test(trimmed)) {
    return "รหัส Pack Size ต้องประกอบด้วยตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษเท่านั้น";
  }
  
  if (ONLY_DIGITS_REGEX.test(trimmed)) {
    return "รหัส Pack Size ห้ามเป็นตัวเลขล้วน (ตัวอย่าง : BOX-50, 12-PKG)";
  }
  
  return null;
}

/** ชื่อพนักงานต้องไม่มีตัวเลข */
export function validateStaffName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "กรุณากรอกชื่อพนักงาน";
  
  if (HAS_DIGIT_REGEX.test(trimmed)) {
    return "ชื่อพนักงานไม่ควรมีตัวเลข";
  }
  
  return null;
}

/** Role Code ต้องเป็นภาษาอังกฤษตัวใหญ่ ตัวเลข หรืออักษรพิเศษเท่านั้น และไม่ใช่ตัวเลขล้วน */
export function validateRoleCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) return "กรุณาระบุ Role Code";
  
  if (!UPPERCASE_NUM_SPECIAL_REGEX.test(trimmed)) {
    return "Role Code ต้องประกอบด้วยตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษเท่านั้น";
  }
  
  if (ONLY_DIGITS_REGEX.test(trimmed)) {
    return "Role Code ห้ามเป็นตัวเลขล้วน (ตัวอย่าง: WAREHOUSE_MGR)";
  }
  
  return null;
}

/** ตรวจสอบค่าจำนวนเต็มบวก — ไม่ให้ใส่จำนวนลบหรือจุดทศนิยม คืนค่า 0 เมื่อค่าว่าง */
export function sanitizePositiveInteger(value: string): number {
  if (value === "") return 0;
  // ลบอักขระที่ไม่ใช่ตัวเลข (รวมถึง - และ .)
  const digitsOnly = value.replace(/[^0-9]/g, "");
  if (!digitsOnly) return 0;
  return parseInt(digitsOnly, 10);
}

/** ตรวจสอบค่าจำนวน — ห้ามเป็น 0, ค่าติดลบ, หรือค่าว่าง */
export function validatePositiveQty(
  value: number | "" | null | undefined,
  fieldName: string,
): string | null {
  if (value === "" || value == null) {
    return `กรุณาระบุ${fieldName}`;
  }
  if (value < 0) {
    return `${fieldName}ต้องไม่เป็นค่าติดลบ`;
  }
  if (value === 0) {
    return `${fieldName}ต้องมากกว่า 0`;
  }
  return null;
}

/** บล็อกไม่ให้พิมพ์เครื่องหมาย -, +, ., e ใน input[type=number] */
export function blockNonDigitKeys(e: KeyboardEvent | import("react").KeyboardEvent) {
  if (["-", "+", ".", "e", "E"].includes(e.key)) {
    e.preventDefault();
  }
}

/** บล็อกไม่ให้พิมพ์เครื่องหมาย -, +, e ใน input[type=number] (อนุญาตจุดทศนิยมได้) */
export function blockNegativeKeys(e: KeyboardEvent | import("react").KeyboardEvent) {
  if (["-", "+", "e", "E"].includes(e.key)) {
    e.preventDefault();
  }
}

/** ตรวจสอบค่าตัวเลขไม่ติดลบ — ใช้เป็น safety-net สำหรับ Mobile ที่ onKeyDown บล็อกไม่ได้ */
export function validateNonNegativeNumber(
  value: string,
  fieldName: string,
): string | null {
  if (value === "") return null; // ค่าว่างไม่ถือว่าผิด
  const num = Number(value);
  if (isNaN(num)) return `${fieldName}ต้องเป็นตัวเลขเท่านั้น`;
  if (num < 0) return `${fieldName}ต้องไม่เป็นค่าติดลบ`;
  return null;
}

/** ตรวจสอบเวลาเริ่มและสิ้นสุดกะการทำงาน */
export function validateShiftTimes(startTime: string, endTime: string): string | null {
  const s = startTime?.trim();
  const e = endTime?.trim();
  
  if (!s || !e) return "กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดให้ครบถ้วน";
  
  const timeFormat = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timeFormat.test(s) || !timeFormat.test(e)) {
    return "รูปแบบเวลาไม่ถูกต้อง (ตัวอย่าง: 08:00)";
  }

  if (s === e) return "เวลาเริ่มและเวลาสิ้นสุดไม่ควรเป็นเวลาเดียวกัน";
  // if (s > e) return "เวลาสิ้นสุดต้องไม่น้อยกว่าเวลาเริ่มกะ";
  
  return null;
}

/** ตรวจสอบความถูกต้องของข้อมูล Shift ทั้งหมดก่อนบันทึก */
export function validateShiftForm(name: string, startTime: string, endTime: string): string | null {
  const trimmedName = name.trim();
  if (!trimmedName) return "กรุณาระบุชื่อกะ";
  
  const timeError = validateShiftTimes(startTime, endTime);
  if (timeError) return timeError;
  
  return null;
}

/** ตรวจสอบว่ามีการกรอกข้อมูล slots อย่างน้อย 1 ช่องหรือไม่ */
export function validateSlots(slots: (number | null)[]): string | null {
  const hasValue = slots.some((slot) => slot !== null && slot !== undefined);
  if (!hasValue) {
    return "กรุณากรอกข้อมูล slots";
  }
  return null;
}

/** ตรวจสอบ Username (ขั้นต่ำ 4 ตัว, ภาษาอังกฤษ/ตัวเลข/จุด/ขีดล่าง) */
export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (!trimmed) return "กรุณาระบุ Username";
  if (trimmed.length < 4) return "Username ต้องมีความยาวอย่างน้อย 4 ตัวอักษร";
  if (!USERNAME_REGEX.test(trimmed)) {
    return "Username ต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข จุด (.) หรือขีดล่าง (_) เท่านั้น";
  }
  return null;
}

/** ตรวจสอบรหัสผ่านตามมาตรฐานสากล */
export function validatePassword(password: string): string | null {
  if (!password) return "กรุณาระบุรหัสผ่าน";
  if (password.length < 8) return "รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร";
  if (!PASSWORD_REGEX.test(password)) {
    return "รหัสผ่านต้องประกอบด้วยตัวอักษรพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข และอักขระพิเศษ (@$!%*?&) อย่างละอย่างน้อย 1 ตัว";
  }
  return null;
}

/** ตรวจสอบชื่อ-นามสกุล (ขั้นต่ำ 2 ตัว, ห้ามมีตัวเลข) */
export function validateFullName(name: string, fieldLabel: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return `กรุณาระบุ${fieldLabel}`;
  if (trimmed.length < 2) return `${fieldLabel}ต้องมีความยาวอย่างน้อย 2 ตัวอักษร`;
  if (HAS_DIGIT_REGEX.test(trimmed)) {
    return `${fieldLabel}ไม่ควรมีตัวเลข`;
  }
  return null;
}

/** ตรวจสอบรูปแบบอีเมล */
export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return "กรุณาระบุอีเมล";
  if (!EMAIL_REGEX.test(trimmed)) {
    return "รูปแบบอีเมลไม่ถูกต้อง (ตัวอย่าง: user@example.com)";
  }
  return null;
}
