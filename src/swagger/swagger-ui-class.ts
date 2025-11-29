import { SWAGGER_UI_CONSTANTS } from './constants/swagger-ui.constants';

export class SwaggerUI {
  constructor(private readonly applicationUrl: string) {}

  private customCss: string = `
    * {
       color: #e0e0e0 !important; 
    }
    svg {
      color: #e0e0e0 !important; 
    }
    input {
      color: #000000 !important;
    }
    .swagger-ui { 
      background-color: ${SWAGGER_UI_CONSTANTS.GLOBAL.BACKGROUND_COLOR};
      color: #e0e0e0;
      height: 100vh !important; 
      overflow: auto; 
     }
      .swagger-ui textarea {
  color: #3b4151 !important;
}
    .topbar-wrapper svg { visibility: hidden; }
    .swagger-ui .topbar { display: none }
    .swagger-ui .opblock.opblock-get { background-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.GET.BACKGROUND_COLOR}; border-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.GET.BORDER_COLOR}; }
    .swagger-ui .opblock.opblock-get .opblock-summary-method { background: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.GET.SUMMARY_COLOR}; color: #e0e0e0 !important; }
    .swagger-ui .opblock.opblock-post { background-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.POST.BACKGROUND_COLOR}; border-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.POST.BORDER_COLOR}; }
    .swagger-ui .opblock.opblock-post .opblock-summary-method { background: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.POST.SUMMARY_COLOR}; color: #e0e0e0 !important; }
    .swagger-ui .opblock.opblock-delete { background-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.DELETE.BACKGROUND_COLOR}; border-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.DELETE.BORDER_COLOR}; }
    .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.DELETE.SUMMARY_COLOR}; color: #e0e0e0 !important; }
    .swagger-ui .opblock.opblock-patch { background-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PATCH.BACKGROUND_COLOR}; border-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PATCH.BORDER_COLOR}; }
    .swagger-ui .opblock.opblock-patch .opblock-summary-method { background: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PATCH.SUMMARY_COLOR}; color: #e0e0e0 !important; }
    .swagger-ui .opblock.opblock-put { background-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PUT.BACKGROUND_COLOR}; border-color: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PUT.BORDER_COLOR}; }
    .swagger-ui .opblock.opblock-put .opblock-summary-method { background: ${SWAGGER_UI_CONSTANTS.HTTP_METHODS.PUT.SUMMARY_COLOR}; color: #e0e0e0 !important; } 
    .swagger-ui .btn.authorize { border-color: ${SWAGGER_UI_CONSTANTS.AUTHORIZE.BACKGROUND_COLOR}; color: #ffffff !important; }
    .swagger-ui .btn.authorize svg { fill: ${SWAGGER_UI_CONSTANTS.AUTHORIZE.BACKGROUND_COLOR}; }
    .opblock-section-header { background: rgba(255, 255, 255, 0.2) !important; }
    .body-param__text {background: #121212cf !important;}
    .swagger-ui textarea {color: #e0e0e0 !important; background: #121212cf !important;}
    .btn .authorize {color: #e0e0e0 !important}
    .auth-wrapper {color: #000000 !important;}
    .swagger-ui .scheme-container {
        top: 10px;
        position: fixed;
        right: 40px;
        background: rgba(255, 255, 255, 0.2) !important; 
        border-radius: 12px;
        z-index: 50;
    }
    .modal-ux-content  *, .modal-ux-header *, .auth-btn-wrapper button {
      color: #121212 !important
    }`;

  private swaggerOptions = {
    persistAuthorization: true,
    docExpansion: 'none',
  };

  public customOptions = {
    customCss: this.customCss,
    swaggerOptions: this.swaggerOptions,
  };
}
