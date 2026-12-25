import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfigService, AppSetting } from '../../shared/services/config.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  settings: AppSetting = {
    id: 1,
    appName: '',
    defaultLanguage: 'en',
    timeZone: 'UTC',
    dateFormat: 'yyyy-MM-dd',
    primaryColor: '#6366f1',
    secondaryColor: '#8b5cf6',
    fontFamily: 'Inter',
    themeMode: 'LIGHT'
  };

  isLoading = false;
  successMessage = '';
  errorMessage = '';
  activeSection = 'branding';

  fontOptions = ['Inter', 'Plus Jakarta Sans', 'Roboto', 'Montserrat', 'Poppins', 'Open Sans'];
  languageOptions = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'ar', name: 'العربية' }
  ];
  timezoneOptions = ['UTC', 'Africa/Tunis', 'Europe/Paris', 'America/New_York'];
  dateFormatOptions = ['yyyy-MM-dd', 'dd/MM/yyyy', 'MM/dd/yyyy'];

  constructor(
    private configService: ConfigService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const current = this.configService.currentSettings;
    if (current) {
      this.settings = { ...current };
    } else {
      this.loadSettings();
    }

    // Subscribe to query parameters to switch sections
    this.route.queryParams.subscribe(params => {
      if (params['section']) {
        this.activeSection = params['section'];
      }
    });
  }

  loadSettings(): void {
    this.isLoading = true;
    this.configService.loadConfig().then(() => {
      const current = this.configService.currentSettings;
      if (current) this.settings = { ...current };
      this.isLoading = false;
    });
  }

  saveSettings(): void {
    this.isLoading = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.configService.updateSettings(this.settings).subscribe({
      next: (updated) => {
        this.isLoading = false;
        this.successMessage = 'Settings updated successfully!';
        this.configService.applySettings(updated);
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to update settings. Please try again.';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  setActiveSection(section: string): void {
    this.activeSection = section;
  }
}
