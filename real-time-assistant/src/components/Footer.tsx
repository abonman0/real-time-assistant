import React from 'react';
import { Mail, HelpCircle, BookOpen, Shield, FileText } from 'lucide-react';

interface FooterProps {
  language: 'en' | 'tr';
}

export function Footer({ language }: FooterProps) {
  const t = {
    en: {
      support: 'Support & Help',
      email: 'support@speakai.com',
      help: 'Help Center',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      faq: 'FAQ',
      documentation: 'Documentation',
      contactUs: 'Contact Us',
      needHelp: 'Need help? We\'re here for you!',
      copyright: '© 2025 SpeakAI. All rights reserved.',
      secureNote: 'All data is encrypted and secure (HTTPS)'
    },
    tr: {
      support: 'Destek & Yardım',
      email: 'support@speakai.com',
      help: 'Yardım Merkezi',
      privacy: 'Gizlilik Politikası',
      terms: 'Hizmet Şartları',
      faq: 'SSS',
      documentation: 'Dökümanlar',
      contactUs: 'İletişim',
      needHelp: 'Yardıma mı ihtiyacınız var? Buradayız!',
      copyright: '© 2025 SpeakAI. Tüm hakları saklıdır.',
      secureNote: 'Tüm veriler şifrelenmiş ve güvenlidir (HTTPS)'
    }
  };

  const content = t[language];

  return (
    <footer className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-t border-gray-200 dark:border-gray-700 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Support Section */}
          <div>
            <h3 className="text-gray-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px' }}>
              <HelpCircle className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
              {content.support}
            </h3>
            <ul className="space-y-3">
              <li>
                <a 
                  href={`mailto:${content.email}`}
                  className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  <Mail className="w-4 h-4" />
                  {content.email}
                </a>
              </li>
              <li>
                <a 
                  href="#help"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.help}
                </a>
              </li>
              <li>
                <a 
                  href="#faq"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.faq}
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-gray-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px' }}>
              <BookOpen className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
              {content.documentation}
            </h3>
            <ul className="space-y-3">
              <li>
                <a 
                  href="#docs"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.documentation}
                </a>
              </li>
              <li>
                <a 
                  href="#contact"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.contactUs}
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-gray-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px' }}>
              <FileText className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
              {language === 'en' ? 'Legal' : 'Yasal'}
            </h3>
            <ul className="space-y-3">
              <li>
                <a 
                  href="#privacy"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.privacy}
                </a>
              </li>
              <li>
                <a 
                  href="#terms"
                  className="text-gray-600 dark:text-gray-400 hover:text-[#4A6CF7] dark:hover:text-[#6B8EF8] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}
                >
                  {content.terms}
                </a>
              </li>
            </ul>
          </div>

          {/* Help Message */}
          <div>
            <div className="bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-xl p-4 border border-[#4A6CF7]/20 dark:border-[#6B8EF8]/30">
              <h4 className="text-[#4A6CF7] dark:text-[#6B8EF8] mb-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '14px' }}>
                {content.needHelp}
              </h4>
              <p className="text-gray-600 dark:text-gray-400 mb-3" style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px' }}>
                {language === 'en' 
                  ? 'Reach out to our support team anytime.'
                  : 'Destek ekibimize istediğiniz zaman ulaşın.'}
              </p>
              <a 
                href={`mailto:${content.email}`}
                className="inline-flex items-center gap-2 text-[#4A6CF7] dark:text-[#6B8EF8] hover:underline"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 600 }}
              >
                <Mail className="w-4 h-4" />
                {language === 'en' ? 'Email Support' : 'E-posta Gönder'}
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-gray-600 dark:text-gray-400 text-center sm:text-left" style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}>
              {content.copyright}
            </p>
            
            {/* NFR5: HTTPS Security Notice */}
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <Shield className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px' }}>
                {content.secureNote}
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
