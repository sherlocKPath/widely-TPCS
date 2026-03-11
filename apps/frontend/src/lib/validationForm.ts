const UPPERCASE_NUM_SPECIAL_REGEX = /^[A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]+$/;
const ONLY_DIGITS_REGEX = /^\d+$/;
const HAS_DIGIT_REGEX = /\d/;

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
