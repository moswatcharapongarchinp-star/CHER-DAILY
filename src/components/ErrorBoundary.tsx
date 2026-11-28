import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'ระบบไม่สามารถเชื่อมต่อข้อมูลได้ในขณะนี้ กรุณารีเฟรชหน้าหรือลองเข้าสู่ระบบใหม่อีกครั้ง';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'โควต้าการใช้งานฐานข้อมูลรายวันเต็มแล้ว ระบบจะรีเซ็ตโควต้าในวันถัดไป';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'คุณยังไม่มีสิทธิ์เข้าถึงข้อมูลครอบครัวนี้ กรุณาตรวจสอบรหัสเชิญหรือเข้าสู่ระบบด้วยบัญชี Google ที่ได้รับเชิญ';
      }

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-pure-card rounded-3xl p-6 border border-outline-variant/30 shadow-xl text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-[30px]">error_outline</span>
            </div>
            <h2 className="text-[18px] font-extrabold text-on-surface">
              เกิดข้อผิดพลาดในการโหลดข้อมูล
            </h2>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-bold shadow-sm hover:brightness-105 cursor-pointer"
            >
              รีเฟรชหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
