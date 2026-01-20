import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';
import { logger } from './logger';

interface QRCodeOptions {
  size?: number;
  margin?: number;
  colorDark?: string;
  colorLight?: string;
}

export class QRCodeGenerator {
  private uploadPath: string;

  constructor() {
    this.uploadPath = process.env.UPLOAD_PATH || './uploads';
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory() {
    const qrDir = path.join(this.uploadPath, 'qr-codes');
    if (!fs.existsSync(qrDir)) {
      fs.mkdirSync(qrDir, { recursive: true });
      logger.info(`Created QR codes directory: ${qrDir}`);
    }
  }

  /**
   * Generate QR code as base64 string
   */
  async generateBase64(data: string, options?: QRCodeOptions): Promise<string> {
    try {
      const qrOptions = {
        width: options?.size || parseInt(process.env.QR_CODE_SIZE || '200'),
        margin: options?.margin || parseInt(process.env.QR_CODE_MARGIN || '2'),
        color: {
          dark: options?.colorDark || process.env.QR_CODE_COLOR_DARK || '#000000',
          light: options?.colorLight || process.env.QR_CODE_COLOR_LIGHT || '#FFFFFF'
        }
      };

      const qrCodeDataURL = await QRCode.toDataURL(data, qrOptions);
      return qrCodeDataURL;
    } catch (error) {
      logger.error('Error generating QR code base64:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Generate QR code and save as file
   */
  async generateFile(data: string, filename: string, options?: QRCodeOptions): Promise<string> {
    try {
      const qrOptions = {
        width: options?.size || parseInt(process.env.QR_CODE_SIZE || '200'),
        margin: options?.margin || parseInt(process.env.QR_CODE_MARGIN || '2'),
        color: {
          dark: options?.colorDark || process.env.QR_CODE_COLOR_DARK || '#000000',
          light: options?.colorLight || process.env.QR_CODE_COLOR_LIGHT || '#FFFFFF'
        }
      };

      const qrDir = path.join(this.uploadPath, 'qr-codes');
      const filePath = path.join(qrDir, `${filename}.png`);
      
      await QRCode.toFile(filePath, data, qrOptions);
      
      // Return relative path for database storage
      const relativePath = path.join('qr-codes', `${filename}.png`);
      
      logger.info(`QR code generated: ${filePath}`);
      return relativePath;
    } catch (error) {
      logger.error('Error generating QR code file:', error);
      throw new Error('Failed to generate QR code file');
    }
  }

  /**
   * Generate QR code for box
   */
  async generateBoxQR(boxId: string): Promise<{ qrCode: string; qrCodeImage: string }> {
    try {
      // QR code data includes box ID and tracking URL
      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const qrData = JSON.stringify({
        type: 'BOX',
        boxId: boxId,
        url: `${baseUrl}/scan/${boxId}`,
        timestamp: new Date().toISOString()
      });

      // Generate both base64 and file
      const qrCodeBase64 = await this.generateBase64(qrData);
      const qrCodeImage = await this.generateFile(qrData, `box-${boxId}`);

      return {
        qrCode: qrData,
        qrCodeImage: qrCodeImage
      };
    } catch (error) {
      logger.error(`Error generating QR code for box ${boxId}:`, error);
      throw error;
    }
  }

  /**
   * Parse QR code data
   */
  parseQRData(qrData: string): { type: string; boxId: string; url?: string; timestamp?: string } | null {
    try {
      const parsed = JSON.parse(qrData);
      if (parsed.type === 'BOX' && parsed.boxId) {
        return parsed;
      }
      return null;
    } catch (error) {
      // If not JSON, treat as plain box ID
      return {
        type: 'BOX',
        boxId: qrData
      };
    }
  }

  /**
   * Validate QR code data
   */
  validateQRData(qrData: string): boolean {
    const parsed = this.parseQRData(qrData);
    return parsed !== null && parsed.boxId.length > 0;
  }

  /**
   * Delete QR code file
   */
  async deleteQRFile(qrCodeImage: string): Promise<void> {
    try {
      const filePath = path.join(this.uploadPath, qrCodeImage);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info(`QR code file deleted: ${filePath}`);
      }
    } catch (error) {
      logger.error('Error deleting QR code file:', error);
    }
  }
}

export const qrCodeGenerator = new QRCodeGenerator();
