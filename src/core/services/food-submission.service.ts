import { adminService, type AdminFoodInput } from './admin.service';
import { nutritionService, type FoodSubmissionInput } from './nutrition.service';

export type FoodActorRole = 'USER' | 'ADMIN';

/** Chọn đúng luồng nghiệp vụ; backend vẫn là lớp phân quyền cuối cùng. */
export const foodSubmissionService = {
  create: (role: FoodActorRole, dto: FoodSubmissionInput | AdminFoodInput) =>
    role === 'ADMIN'
      ? adminService.createFood(dto as AdminFoodInput)
      : nutritionService.submitFoodForReview(dto as FoodSubmissionInput),
};
