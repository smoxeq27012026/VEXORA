//! VEXORA native core.
//!
//! This crate is deliberately isolated from the existing Electron/Three.js app.
//! New import, geometry, material and rendering subsystems will be introduced
//! here incrementally, with the current renderer kept as a working fallback.

use glam::{Mat4, Vec3};
use serde::{Deserialize, Serialize};

/// Stable identifier for a mesh within an imported scene.
pub type MeshId = u64;

/// Renderer-independent transform for an imported scene node.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Transform {
    /// Column-major 4x4 transform matrix.
    pub matrix: [[f32; 4]; 4],
}

impl Default for Transform {
    fn default() -> Self {
        Self::from_matrix(Mat4::IDENTITY)
    }
}

impl Transform {
    pub fn from_matrix(matrix: Mat4) -> Self {
        Self {
            matrix: matrix.to_cols_array_2d(),
        }
    }

    pub fn from_translation(translation: Vec3) -> Self {
        Self::from_matrix(Mat4::from_translation(translation))
    }

    pub fn matrix(self) -> Mat4 {
        Mat4::from_cols_array_2d(&self.matrix)
    }
}

/// Minimal mesh metadata shared by importers and renderer backends.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MeshDescriptor {
    pub id: MeshId,
    pub name: String,
    pub vertex_count: u32,
    pub index_count: u32,
    pub material_slots: u32,
    pub transform: Transform,
}

impl MeshDescriptor {
    pub fn is_empty(&self) -> bool {
        self.vertex_count == 0 || self.index_count == 0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn identity_transform_round_trips() {
        let transform = Transform::default();
        assert_eq!(transform.matrix(), Mat4::IDENTITY);
    }

    #[test]
    fn translation_transform_round_trips() {
        let transform = Transform::from_translation(Vec3::new(1.0, 2.0, 3.0));
        assert_eq!(
            transform.matrix().w_axis.truncate(),
            Vec3::new(1.0, 2.0, 3.0)
        );
    }

    #[test]
    fn empty_mesh_is_detected() {
        let mesh = MeshDescriptor {
            id: 1,
            name: "empty".into(),
            vertex_count: 0,
            index_count: 0,
            material_slots: 1,
            transform: Transform::default(),
        };
        assert!(mesh.is_empty());
    }
}
